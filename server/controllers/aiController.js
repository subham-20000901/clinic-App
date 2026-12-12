import mongoose from "mongoose";
import Appointment from "../models/Appointment.js";
import { summarizeNotes, AiError } from "../utils/gemini.js";
import { logActivity } from "../utils/audit.js";

const MAX_NOTES_LENGTH = 5000;

// POST /api/ai/summary/:appointmentId   (staff only)
// Body: { medicalNotes: "..." }
// Saves the notes, asks Gemini for a summary, saves the summary.
// Calling it again simply makes a new summary (that is the "regenerate" feature).
export const generateAiSummary = async (req, res) => {
  try {
    const { appointmentId } = req.params;
    const { medicalNotes } = req.body;

    // 1. Validate the input
    if (!mongoose.isValidObjectId(appointmentId)) {
      return res.status(400).json({ message: "Invalid appointment id" });
    }
    if (typeof medicalNotes !== "string" || !medicalNotes.trim()) {
      return res
        .status(400)
        .json({ message: "Please write some medical notes first" });
    }
    if (medicalNotes.length > MAX_NOTES_LENGTH) {
      return res.status(400).json({
        message: `Notes are too long (maximum ${MAX_NOTES_LENGTH} characters)`,
      });
    }

    const appointment = await Appointment.findById(appointmentId);
    if (!appointment) {
      return res.status(404).json({ message: "Appointment not found" });
    }

    // 2. Save the notes FIRST, so the staff's typing is never lost
    // even if the AI service fails in the next step.
    appointment.medicalNotes = medicalNotes.trim();
    await appointment.save();

    // 3. Ask Gemini (through our backend only)
    let summary;
    try {
      summary = await summarizeNotes(appointment.medicalNotes);
    } catch (error) {
      if (error instanceof AiError) {
        return res.status(error.statusCode).json({
          message: `${error.message} Your notes were saved.`,
        });
      }
      throw error; // unknown error: handled by the outer catch
    }

    // 4. Save the summary and send everything back
    appointment.aiSummary = summary;
    await appointment.save();
    await appointment.populate([
      { path: "patientId", select: "name email" },
      { path: "doctorId", select: "name specialization" },
    ]);

    await logActivity({
      actor: req.user,
      action: "generated_ai_summary",
      entityType: "Appointment",
      entityId: appointment._id,
      details: `Generated AI summary for ${appointment.patientId?.name || "patient"} (${appointment.doctorId?.name || "doctor"})`,
      meta: { appointmentId: String(appointment._id) },
    });

    res.json({ message: "Summary generated", appointment });
  } catch (error) {
    console.error("AI summary error:", error.message);
    res.status(500).json({ message: "Could not generate the summary" });
  }
};
