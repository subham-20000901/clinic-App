import api from "./api";

export const bookAppointment = async (bookingData) => {
  const response = await api.post("/appointments", bookingData);
  return response.data;
};

export const getMyAppointments = async () => {
  const response = await api.get("/appointments/my");
  return response.data;
};

export const getAppointmentById = async (id) => {
  const response = await api.get(`/appointments/${id}`);
  return response.data;
};
