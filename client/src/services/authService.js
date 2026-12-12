import api from "./api";

export const registerRequest = async (formData) => {
  const response = await api.post("/auth/register", formData);
  return response.data;
};

export const loginRequest = async (credentials) => {
  const response = await api.post("/auth/login", credentials);
  return response.data;
};
