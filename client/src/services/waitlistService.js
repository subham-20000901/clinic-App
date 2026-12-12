import api from "./api";

export const joinWaitlist = async (payload) => (await api.post("/waitlist", payload)).data;
export const getMyWaitlist = async () => (await api.get("/waitlist/my")).data;
export const cancelWaitlistEntry = async (id) => (await api.patch(`/waitlist/${id}/cancel`)).data;
export const getWaitlistAdmin = async (params = {}) => (await api.get("/waitlist", { params })).data;
