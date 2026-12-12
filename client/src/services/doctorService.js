import api from "./api";

export const getDoctors = async () => {
  const response = await api.get("/doctors");
  return response.data;
};

// date must look like "2026-12-15"
export const getDoctorSlots = async (doctorId, date) => {
  const response = await api.get(`/doctors/${doctorId}/slots`, {
    params: { date },
  });
  return response.data;
};
