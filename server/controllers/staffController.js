import mongoose from "mongoose";
import Appointment from "../models/Appointment.js";
import User from "../models/User.js";
import Waitlist from "../models/Waitlist.js";
import {
  parseDateString,
  getTodayUTC,
  timeToMinutes,
} from "../utils/dateUtils.js";
import { emitQueueUpdate } from "../utils/socket.js";
import { logActivity } from "../utils/audit.js";
import { createNotification } from "../utils/notify.js";

// The only statuses an appointment can have
const STATUS_OPTIONS = ["Waiting", "Checked In", "Completed", "Cancelled"];

// Reads ?date=YYYY-MM-DD from the URL. If no date is given, uses today.
// Returns null if the date is invalid.
const getDateFromQuery = (query) => {
  if (!query.date) {
    return getTodayUTC();
  }
  return parseDateString(query.date);
};

// GET /api/staff/stats?date=2026-12-15
// Counts the appointments of one day, grouped by status.
export const getDashboardStats = async (req, res) => {
  try {
    const date = getDateFromQuery(req.query);
    if (!date) {
      return res
        .status(400)
        .json({ message: "Please provide a valid date as YYYY-MM-DD" });
    }

    // Aggregation = "group and count" inside MongoDB.
    // Step 1 ($match): keep only the appointments of this date.
    // Step 2 ($group): make one group per status and count how many are in each.
    // Result looks like: [ { _id: "Waiting", count: 3 }, { _id: "Completed", count: 1 } ]
    const groups = await Appointment.aggregate([
      { $match: { appointmentDate: date } },
      { $group: { _id: "$status", count: { $sum: 1 } } },
    ]);

    // Turn that list into a simple object for the frontend
    const stats = {
      total: 0,
      waiting: 0,
      checkedIn: 0,
      completed: 0,
      cancelled: 0,
    };
    groups.forEach((group) => {
      stats.total += group.count;
      if (group._id === "Waiting") stats.waiting = group.count;
      if (group._id === "Checked In") stats.checkedIn = group.count;
      if (group._id === "Completed") stats.completed = group.count;
      if (group._id === "Cancelled") stats.cancelled = group.count;
    });

    res.json({ stats });
  } catch (error) {
    console.error("Dashboard stats error:", error.message);
    res.status(500).json({ message: "Could not load statistics" });
  }
};

// GET /api/staff/appointments?date=2026-12-15
// The daily patient queue: all appointments of one day, earliest first.
export const getDailyAppointments = async (req, res) => {
  try {
    const date = getDateFromQuery(req.query);
    if (!date) {
      return res
        .status(400)
        .json({ message: "Please provide a valid date as YYYY-MM-DD" });
    }

    const appointments = await Appointment.find({ appointmentDate: date })
      .populate("patientId", "name email")
      .populate("doctorId", "name specialization");

    // Sort by time of day
    appointments.sort(
      (a, b) => timeToMinutes(a.timeSlot) - timeToMinutes(b.timeSlot)
    );

    res.json({ appointments });
  } catch (error) {
    console.error("Daily appointments error:", error.message);
    res.status(500).json({ message: "Could not load appointments" });
  }
};

// PATCH /api/staff/appointments/:id/status
// Body: { status: "Checked In" }
export const updateAppointmentStatus = async (req, res) => {
  try {
    const { status } = req.body;

    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid appointment id" });
    }
    if (!STATUS_OPTIONS.includes(status)) {
      return res.status(400).json({
        message: `Status must be one of: ${STATUS_OPTIONS.join(", ")}`,
      });
    }

    const appointment = await Appointment.findById(req.params.id);
    if (!appointment) {
      return res.status(404).json({ message: "Appointment not found" });
    }

    const previousStatus = appointment.status;
    appointment.status = status;
    await appointment.save();

    // Fill in patient and doctor details before sending back
    await appointment.populate([
      { path: "patientId", select: "name email" },
      { path: "doctorId", select: "name specialization" },
    ]);

    const dateStr = new Date(appointment.appointmentDate).toISOString().slice(0, 10);
    emitQueueUpdate({ type: "status_changed", date: dateStr, appointmentId: appointment._id, status, previousStatus });

    await logActivity({
      actor: req.user,
      action: "updated_appointment_status",
      entityType: "Appointment",
      entityId: appointment._id,
      details: `Changed status from ${previousStatus} to ${status} for ${appointment.patientId?.name || "patient"} (${dateStr} ${appointment.timeSlot})`,
      meta: { previousStatus, status, date: dateStr },
    });

    // If cancelled, notify active waitlist entries for same doctor/date (and matching slot or any-slot).
    if (status === "Cancelled" && previousStatus !== "Cancelled") {
      const waitlistEntries = await Waitlist.find({
        doctorId: appointment.doctorId?._id || appointment.doctorId,
        appointmentDate: appointment.appointmentDate,
        status: "Active",
        $or: [{ timeSlot: "" }, { timeSlot: appointment.timeSlot }],
      }).populate("patientId", "name email");

      for (const entry of waitlistEntries) {
        entry.status = "Notified";
        entry.notifiedAt = new Date();
        await entry.save();

        if (entry.patientId?._id) {
          const msg = `A slot opened up with ${appointment.doctorId?.name || "a doctor"} on ${dateStr} at ${appointment.timeSlot}. Please book it soon.`;
          await createNotification({
            userId: entry.patientId._id,
            type: "waitlist",
            title: "Appointment slot available",
            message: msg,
            meta: { doctorId: String(appointment.doctorId?._id || ""), appointmentDate: dateStr, timeSlot: appointment.timeSlot },
            email: entry.patientId.email
              ? {
                  to: entry.patientId.email,
                  subject: "CareClinic: appointment slot available",
                  text: `Hi ${entry.patientId.name || "there"},\n\n${msg}\n\n- CareClinic`,
                }
              : undefined,
          });
        }
      }

      // Also notify the patient whose appointment was cancelled.
      if (appointment.patientId?._id) {
        const cancelMsg = `Your appointment with ${appointment.doctorId?.name || "the doctor"} on ${dateStr} at ${appointment.timeSlot} was cancelled.`;
        await createNotification({
          userId: appointment.patientId._id,
          type: "cancellation",
          title: "Appointment cancelled",
          message: cancelMsg,
          meta: { appointmentId: String(appointment._id), date: dateStr },
          email: appointment.patientId.email
            ? {
                to: appointment.patientId.email,
                subject: "CareClinic: appointment cancelled",
                text: `Hi ${appointment.patientId.name || "there"},\n\n${cancelMsg}\n\n- CareClinic`,
              }
            : undefined,
        });
      }
    }

    res.json({ message: "Status updated", appointment });
  } catch (error) {
    console.error("Update status error:", error.message);
    res.status(500).json({ message: "Could not update status" });
  }
};

// GET /api/staff/patients/:id
// A patient's details and their full appointment history (with notes).
export const getPatientDetails = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid patient id" });
    }

    // Only users with the role "patient" count here
    const patient = await User.findOne({ _id: req.params.id, role: "patient" });
    if (!patient) {
      return res.status(404).json({ message: "Patient not found" });
    }

    const appointments = await Appointment.find({ patientId: patient._id })
      .populate("doctorId", "name specialization")
      .sort({ appointmentDate: -1 });

    res.json({
      patient: {
        id: patient._id,
        name: patient.name,
        email: patient.email,
        createdAt: patient.createdAt,
      },
      appointments,
    });
  } catch (error) {
    console.error("Patient details error:", error.message);
    res.status(500).json({ message: "Could not load patient details" });
  }
};

// PATCH /api/staff/appointments/:id/notes
// Body: { medicalNotes: "..." }
// Saves the notes only (no AI).
export const saveMedicalNotes = async (req, res) => {
  try {
    const { medicalNotes } = req.body;

    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid appointment id" });
    }
    if (typeof medicalNotes !== "string") {
      return res.status(400).json({ message: "medicalNotes must be text" });
    }
    if (medicalNotes.length > 5000) {
      return res
        .status(400)
        .json({ message: "Notes are too long (maximum 5000 characters)" });
    }

    const appointment = await Appointment.findById(req.params.id);
    if (!appointment) {
      return res.status(404).json({ message: "Appointment not found" });
    }

    const newNotes = medicalNotes.trim();

    // If the notes changed, the old AI summary no longer matches them,
    // so we remove it. Staff can generate a fresh one.
    if (newNotes !== appointment.medicalNotes) {
      appointment.medicalNotes = newNotes;
      appointment.aiSummary = "";
    }
    await appointment.save();

    await appointment.populate([
      { path: "patientId", select: "name email" },
      { path: "doctorId", select: "name specialization" },
    ]);

    await logActivity({
      actor: req.user,
      action: "saved_medical_notes",
      entityType: "Appointment",
      entityId: appointment._id,
      details: `Saved medical notes for ${appointment.patientId?.name || "patient"} (${appointment.doctorId?.name || "doctor"})`,
      meta: { appointmentId: String(appointment._id) },
    });

    res.json({ message: "Notes saved", appointment });
  } catch (error) {
    console.error("Save notes error:", error.message);
    res.status(500).json({ message: "Could not save notes" });
  }
};
