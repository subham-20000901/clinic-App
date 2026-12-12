import mongoose from "mongoose";
import Waitlist from "../models/Waitlist.js";
import Doctor from "../models/Doctor.js";
import Appointment from "../models/Appointment.js";
import { parseDateString, getTodayUTC } from "../utils/dateUtils.js";

export const joinWaitlist = async (req, res) => {
  try {
    const { doctorId, appointmentDate, timeSlot, notes } = req.body;
    if (!doctorId || !appointmentDate) {
      return res.status(400).json({ message: "Doctor and date are required" });
    }
    if (!mongoose.isValidObjectId(doctorId)) {
      return res.status(400).json({ message: "Invalid doctor id" });
    }

    const date = parseDateString(appointmentDate);
    if (!date) return res.status(400).json({ message: "Invalid date" });
    if (date < getTodayUTC()) {
      return res.status(400).json({ message: "Date cannot be in the past" });
    }

    const doctor = await Doctor.findById(doctorId);
    if (!doctor || !doctor.isActive) {
      return res.status(404).json({ message: "Doctor not found" });
    }

    if (timeSlot && !doctor.availableSlots.includes(timeSlot)) {
      return res.status(400).json({ message: "Invalid time slot" });
    }

    // If the slot is actually free right now, ask them to book directly.
    if (timeSlot) {
      const slotTaken = await Appointment.findOne({
        doctorId,
        appointmentDate: date,
        timeSlot,
        status: { $ne: "Cancelled" },
      });
      if (!slotTaken) {
        return res.status(400).json({ message: "This slot is currently available. Please book it directly." });
      }
    }

    const existing = await Waitlist.findOne({
      patientId: req.user._id,
      doctorId,
      appointmentDate: date,
      timeSlot: timeSlot || "",
      status: "Active",
    });
    if (existing) {
      return res.status(400).json({ message: "You are already on the waitlist for this slot." });
    }

    const entry = await Waitlist.create({
      patientId: req.user._id,
      doctorId,
      appointmentDate: date,
      timeSlot: timeSlot || "",
      notes: typeof notes === "string" ? notes.slice(0, 500) : "",
    });

    const populated = await Waitlist.findById(entry._id).populate("doctorId", "name specialization");
    res.status(201).json({ message: "Added to waitlist. We will notify you if a slot opens.", entry: populated });
  } catch (error) {
    console.error("Join waitlist error:", error.message);
    res.status(500).json({ message: "Could not join waitlist" });
  }
};

export const getMyWaitlist = async (req, res) => {
  try {
    const entries = await Waitlist.find({ patientId: req.user._id })
      .populate("doctorId", "name specialization")
      .sort({ createdAt: -1 });
    res.json({ entries });
  } catch (error) {
    res.status(500).json({ message: "Could not load waitlist" });
  }
};

export const cancelWaitlistEntry = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid waitlist id" });
    }
    const entry = await Waitlist.findOne({ _id: req.params.id, patientId: req.user._id });
    if (!entry) return res.status(404).json({ message: "Waitlist entry not found" });
    entry.status = "Cancelled";
    await entry.save();
    res.json({ message: "Waitlist entry cancelled", entry });
  } catch (error) {
    res.status(500).json({ message: "Could not cancel waitlist entry" });
  }
};

export const getWaitlistAdmin = async (req, res) => {
  try {
    const { status } = req.query;
    const filter = {};
    if (status) filter.status = status;
    const entries = await Waitlist.find(filter)
      .populate("patientId", "name email")
      .populate("doctorId", "name specialization")
      .sort({ createdAt: -1 })
      .limit(200);
    res.json({ entries });
  } catch (error) {
    res.status(500).json({ message: "Could not load waitlist" });
  }
};
