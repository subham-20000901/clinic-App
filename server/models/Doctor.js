import mongoose from "mongoose";

// The only day names we accept
const DAYS = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
];

const doctorSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, "Doctor name is required"],
    trim: true,
  },
  specialization: {
    type: String,
    required: [true, "Specialization is required"],
    trim: true,
  },
  // Days of the week the doctor works, e.g. ["Monday", "Wednesday"]
  availableDays: {
    // Each item in the list must be one of the valid day names
    type: [{ type: String, enum: DAYS }],
    default: [],
  },
  // Time slots offered every working day, e.g. ["10:00 AM", "10:30 AM"]
  availableSlots: {
    type: [String],
    default: [],
  },
  // Lets us hide a doctor without deleting their old appointments
  isActive: {
    type: Boolean,
    default: true,
  },
});

const Doctor = mongoose.model("Doctor", doctorSchema);

export default Doctor;
