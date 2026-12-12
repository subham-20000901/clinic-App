import mongoose from "mongoose";
import Appointment from "../models/Appointment.js";
import Doctor from "../models/Doctor.js";
import Waitlist from "../models/Waitlist.js";
import {
  parseDateString,
  getDayName,
  getTodayUTC,
  timeToMinutes,
} from "../utils/dateUtils.js";
import { emitQueueUpdate } from "../utils/socket.js";
import { logActivity } from "../utils/audit.js";

// Patient list hides staff-only clinical fields. (Appointment details may expose them for the patient's own report view.)
const HIDE_STAFF_FIELDS = "-medicalNotes -aiSummary";

// POST /api/appointments   (patient only)
// Body: { doctorId, appointmentDate: "2026-12-15", timeSlot: "10:30 AM" }
export const bookAppointment = async (req, res) => {
  try {
    const { doctorId, appointmentDate, timeSlot } = req.body;

    // 1. Are all fields present?
    if (!doctorId || !appointmentDate || !timeSlot) {
      return res.status(400).json({
        message: "Doctor, date and time slot are required",
      });
    }
    if (!mongoose.isValidObjectId(doctorId)) {
      return res.status(400).json({ message: "Invalid doctor id" });
    }

    // 2. Is the date real, and not in the past?
    const date = parseDateString(appointmentDate);
    if (!date) {
      return res
        .status(400)
        .json({ message: "Please provide a valid date as YYYY-MM-DD" });
    }
    if (date < getTodayUTC()) {
      return res
        .status(400)
        .json({ message: "You cannot book an appointment in the past" });
    }

    // 3. Does the doctor exist and is active?
    const doctor = await Doctor.findById(doctorId);
    if (!doctor || !doctor.isActive) {
      return res.status(404).json({ message: "Doctor not found" });
    }

    // 4. Does the doctor work on this weekday?
    const dayName = getDayName(date);
    if (!doctor.availableDays.includes(dayName)) {
      return res
        .status(400)
        .json({ message: `${doctor.name} is not available on ${dayName}` });
    }

    // 5. Is this a real slot of this doctor?
    if (!doctor.availableSlots.includes(timeSlot)) {
      return res.status(400).json({ message: "Invalid time slot" });
    }

    // 6. Polite early check: gives a friendly message in the normal case.
    // This is NOT the real protection (two requests can both pass it).
    // Cancelled appointments do not block the slot.
    const slotAlreadyBooked = await Appointment.findOne({
      doctorId,
      appointmentDate: date,
      timeSlot,
      status: { $ne: "Cancelled" },
    });
    if (slotAlreadyBooked) {
      return res
        .status(409)
        .json({ message: "Sorry, this time slot is already booked" });
    }

    // 7. Save. THIS is where the real protection happens:
    // the unique index in MongoDB lets only ONE request succeed.
    // patientId comes from the login token, never from the request body.
    const appointment = await Appointment.create({
      patientId: req.user._id,
      doctorId,
      appointmentDate: date,
      timeSlot,
    });

    // If this patient was on the waitlist for this slot/day, mark it as booked.
    await Waitlist.updateMany(
      {
        patientId: req.user._id,
        doctorId,
        appointmentDate: date,
        status: { $in: ["Active", "Notified"] },
        $or: [{ timeSlot: "" }, { timeSlot }],
      },
      { $set: { status: "Booked" } }
    );

    const dateStr = appointmentDate;
    emitQueueUpdate({ type: "booked", date: dateStr, doctorId, appointmentId: appointment._id });
    await logActivity({
      actor: req.user,
      action: "booked_appointment",
      entityType: "Appointment",
      entityId: appointment._id,
      details: `Booked ${doctor.name} on ${dateStr} at ${timeSlot}`,
      meta: { doctorId, appointmentDate: dateStr, timeSlot },
    });

    res.status(201).json({
      message: "Appointment booked successfully",
      appointment,
    });
  } catch (error) {
    // Error code 11000 = "duplicate key": another patient grabbed this exact
    // slot a split second before us. We turn it into a friendly message.
    if (error.code === 11000) {
      return res.status(409).json({
        message:
          "Sorry, someone just booked this time slot. Please choose another slot.",
      });
    }

    console.error("Book appointment error:", error.message);
    res.status(500).json({ message: "Could not book appointment" });
  }
};

// GET /api/appointments/my   (patient only)
// Returns the logged-in patient's appointments split into upcoming and previous.
export const getMyAppointments = async (req, res) => {
  try {
    // populate() replaces the doctor's id with the doctor's name and specialization
    const appointments = await Appointment.find({ patientId: req.user._id })
      .select(HIDE_STAFF_FIELDS)
      .populate("doctorId", "name specialization");

    // Sort by date, then by time of day (earliest first)
    appointments.sort((a, b) => {
      const dateDifference = a.appointmentDate - b.appointmentDate;
      if (dateDifference !== 0) return dateDifference;
      return timeToMinutes(a.timeSlot) - timeToMinutes(b.timeSlot);
    });

    const today = getTodayUTC();

    // Upcoming = today or later, and still active (not completed/cancelled)
    const upcoming = appointments.filter((item) => {
      const isActive = item.status === "Waiting" || item.status === "Checked In";
      return item.appointmentDate >= today && isActive;
    });

    // Previous = everything else, newest first
    const previous = appointments
      .filter((item) => !upcoming.includes(item))
      .reverse();

    res.json({ upcoming, previous });
  } catch (error) {
    console.error("Get my appointments error:", error.message);
    res.status(500).json({ message: "Could not load appointments" });
  }
};

// GET /api/appointments/:id
// A patient can open only THEIR OWN appointment. Staff can open any.
export const getAppointmentById = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid appointment id" });
    }

    let query = Appointment.findById(req.params.id)
      .populate("doctorId", "name specialization")
      .populate("patientId", "name email");

    // Patients can view their own appointment report/summary on the details page.
    // (Ownership is enforced below.)

    const appointment = await query;
    if (!appointment) {
      return res.status(404).json({ message: "Appointment not found" });
    }

    // Ownership check
    const isOwner = appointment.patientId._id.equals(req.user._id);
    if (req.user.role === "patient" && !isOwner) {
      return res
        .status(403)
        .json({ message: "You cannot view this appointment" });
    }

    res.json({ appointment });
  } catch (error) {
    console.error("Get appointment error:", error.message);
    res.status(500).json({ message: "Could not load appointment" });
  }
};
