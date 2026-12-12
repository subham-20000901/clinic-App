import api from "./api";

export const getDashboardStats = async (date) => {
  const response = await api.get("/staff/stats", { params: { date } });
  return response.data;
};

export const getDailyAppointments = async (date) => {
  const response = await api.get("/staff/appointments", { params: { date } });
  return response.data;
};

export const updateAppointmentStatus = async (appointmentId, status) => {
  const response = await api.patch(`/staff/appointments/${appointmentId}/status`, {
    status,
  });
  return response.data;
};

export const getPatientDetails = async (patientId) => {
  const response = await api.get(`/staff/patients/${patientId}`);
  return response.data;
};

export const saveMedicalNotes = async (appointmentId, medicalNotes) => {
  const response = await api.patch(`/staff/appointments/${appointmentId}/notes`, {
    medicalNotes,
  });
  return response.data;
};
