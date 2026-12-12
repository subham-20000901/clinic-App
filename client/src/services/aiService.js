import api from "./api";

// Saves the notes AND asks the backend (which asks Gemini) for a summary.
// The Gemini API key lives only on the server, never here.
export const generateSummary = async (appointmentId, medicalNotes) => {
  const response = await api.post(`/ai/summary/${appointmentId}`, {
    medicalNotes,
  });
  return response.data;
};
