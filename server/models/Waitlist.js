import mongoose from "mongoose";

const waitlistSchema = new mongoose.Schema({
  patientId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  doctorId: { type: mongoose.Schema.Types.ObjectId, ref: "Doctor", required: true },
  appointmentDate: { type: Date, required: true },
  timeSlot: { type: String, default: "" },
  status: { type: String, enum: ["Active", "Notified", "Booked", "Cancelled"], default: "Active" },
  notes: { type: String, default: "" },
  notifiedAt: { type: Date, default: null },
  createdAt: { type: Date, default: Date.now },
});

waitlistSchema.index({ doctorId: 1, appointmentDate: 1, status: 1 });
waitlistSchema.index({ patientId: 1, createdAt: -1 });

const Waitlist = mongoose.model("Waitlist", waitlistSchema);
export default Waitlist;
