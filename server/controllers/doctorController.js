import mongoose from "mongoose";
import Doctor from "../models/Doctor.js";
import Appointment from "../models/Appointment.js";
import { parseDateString, getDayName } from "../utils/dateUtils.js";
import { defaultDoctors } from "../utils/defaultDoctors.js";

// Makes sure the predefined doctors exist in the database.
// This runs automatically so booking works even if the seed script was never run.
// It only adds missing default doctors and never overwrites or deletes existing ones.
const ensureDefaultDoctors = async () => {
  const operations = defaultDoctors.map((doctorData) => ({
    updateOne: {
      filter: { name: doctorData.name },
      update: { $setOnInsert: doctorData },
      upsert: true,
    },
  }));

  await Doctor.bulkWrite(operations);
};

// GET /api/doctors
// Returns all active doctors (for the patient's "choose a doctor" step).
export const getDoctors = async (req, res) => {
  try {
    await ensureDefaultDoctors();
    const doctors = await Doctor.find({ isActive: true }).sort({ name: 1 });
    res.json({ doctors });
  } catch (error) {
    console.error("Get doctors error:", error.message);
    res.status(500).json({ message: "Could not load doctors" });
  }
};

// GET /api/doctors/:id
export const getDoctorById = async (req, res) => {
  try {
    // An id that is not shaped like a MongoDB id would crash findById
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid doctor id" });
    }

    const doctor = await Doctor.findById(req.params.id);
    if (!doctor || !doctor.isActive) {
      return res.status(404).json({ message: "Doctor not found" });
    }

    res.json({ doctor });
  } catch (error) {
    console.error("Get doctor error:", error.message);
    res.status(500).json({ message: "Could not load doctor" });
  }
};

// GET /api/doctors/:id/slots?date=2026-12-15
// Returns every slot of that doctor for that date, and whether each is free.
export const getDoctorSlots = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid doctor id" });
    }

    // req.query holds the part of the URL after the "?"
    const date = parseDateString(req.query.date);
    if (!date) {
      return res
        .status(400)
        .json({ message: "Please provide a valid date as YYYY-MM-DD" });
    }

    const doctor = await Doctor.findById(req.params.id);
    if (!doctor || !doctor.isActive) {
      return res.status(404).json({ message: "Doctor not found" });
    }

    // Does this doctor work on this weekday?
    const dayName = getDayName(date);
    if (!doctor.availableDays.includes(dayName)) {
      return res.json({
        date: req.query.date,
        dayName,
        isWorkingDay: false,
        slots: [],
      });
    }

    // Find slots already booked on this date.
    // Cancelled appointments do not block a slot.
    const bookedAppointments = await Appointment.find({
      doctorId: doctor._id,
      appointmentDate: date,
      status: { $ne: "Cancelled" },
    });
    const bookedSlots = bookedAppointments.map((item) => item.timeSlot);

    // Build the list: each slot + is it still free?
    const slots = doctor.availableSlots.map((time) => {
      return { time, isAvailable: !bookedSlots.includes(time) };
    });

    res.json({ date: req.query.date, dayName, isWorkingDay: true, slots });
  } catch (error) {
    console.error("Get slots error:", error.message);
    res.status(500).json({ message: "Could not load time slots" });
  }
};

// POST /api/doctors   (staff only)
export const createDoctor = async (req, res) => {
  try {
    const { name, specialization, availableDays, availableSlots } = req.body;

    if (!name || !specialization) {
      return res
        .status(400)
        .json({ message: "Name and specialization are required" });
    }
    if (!Array.isArray(availableDays) || availableDays.length === 0) {
      return res
        .status(400)
        .json({ message: "availableDays must be a non-empty list" });
    }
    if (!Array.isArray(availableSlots) || availableSlots.length === 0) {
      return res
        .status(400)
        .json({ message: "availableSlots must be a non-empty list" });
    }

    const doctor = await Doctor.create({
      name,
      specialization,
      availableDays,
      availableSlots,
    });

    res.status(201).json({ message: "Doctor added", doctor });
  } catch (error) {
    // Mongoose validation errors (like a wrong day name) are the user's mistake
    if (error.name === "ValidationError") {
      return res.status(400).json({ message: error.message });
    }
    console.error("Create doctor error:", error.message);
    res.status(500).json({ message: "Could not add doctor" });
  }
};
