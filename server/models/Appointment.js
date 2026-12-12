import mongoose from "mongoose";

const appointmentSchema = new mongoose.Schema({
  // "ref" connects this field to another collection.
  // We store only the _id of the patient, not a copy of their data.
  patientId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true,
  },
  doctorId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Doctor",
    required: true,
  },
  // We will always save the date as midnight UTC (from text like "2026-12-15"),
  // so the same day is never shifted by time zones.
  appointmentDate: {
    type: Date,
    required: true,
  },
  // Example: "10:30 AM"
  timeSlot: {
    type: String,
    required: true,
  },
  status: {
    type: String,
    enum: ["Waiting", "Checked In", "Completed", "Cancelled"],
    default: "Waiting",
  },
  medicalNotes: {
    type: String,
    default: "",
  },
  aiSummary: {
    type: String,
    default: "",
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

// ---------------------------------------------------------------
// DOUBLE BOOKING PREVENTION (compound unique index)
// ---------------------------------------------------------------
// This tells MongoDB: "no two active appointments may have the SAME
// doctor + SAME date + SAME time slot".
// Cancelled appointments do not block the slot (so waitlist can work).
// MongoDB itself enforces this rule, even if two requests arrive
// at the exact same moment. The second one is rejected with a
// "duplicate key" error (code 11000), which we catch in the controller.
appointmentSchema.index(
  { doctorId: 1, appointmentDate: 1, timeSlot: 1 },
  {
    unique: true,
    partialFilterExpression: { status: { $in: ["Waiting", "Checked In", "Completed"] } },
  }
);

const Appointment = mongoose.model("Appointment", appointmentSchema);

export default Appointment;
