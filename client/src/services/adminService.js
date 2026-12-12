import api from "./api";

export const getAdminOverview = async () => (await api.get("/admin/overview")).data;
export const getAdminUsers = async (role) => (await api.get("/admin/users", { params: role ? { role } : {} })).data;
export const createStaffUser = async (payload) => (await api.post("/admin/users", payload)).data;
export const updateUserRole = async (id, role) => (await api.patch(`/admin/users/${id}/role`, { role })).data;

export const getAdminDoctors = async () => (await api.get("/admin/doctors")).data;
export const createDoctor = async (payload) => (await api.post("/admin/doctors", payload)).data;
export const updateDoctor = async (id, payload) => (await api.put(`/admin/doctors/${id}`, payload)).data;
export const deleteDoctor = async (id) => (await api.delete(`/admin/doctors/${id}`)).data;

export const getAdminAppointments = async (params = {}) => (await api.get("/admin/appointments", { params })).data;
export const getDoctorAnalytics = async (params = {}) => (await api.get("/admin/analytics/doctors", { params })).data;
export const getAuditLogs = async (params = {}) => (await api.get("/admin/audit-logs", { params })).data;
export const getSettings = async () => (await api.get("/admin/settings")).data;
export const updateSettings = async (payload) => (await api.put("/admin/settings", payload)).data;
