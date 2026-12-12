// Small helpers shared by the test scripts.
import { getDayName } from "../utils/dateUtils.js";

export const API_URL = process.env.API_URL || "http://localhost:5000/api";

const ONE_DAY = 24 * 60 * 60 * 1000;

// Calls the API and returns { status, data }.
export const callApi = async (path, method = "GET", body = null, token = null) => {
  const headers = { "Content-Type": "application/json" };
  if (token) headers.Authorization = `Bearer ${token}`;

  const response = await fetch(API_URL + path, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await response.json();
  return { status: response.status, data };
};

// Registers a dummy patient. Returns { token, user, email }.
export const createTestPatient = async (label) => {
  const email = `test.${label}.${Date.now()}@test.com`;
  const result = await callApi("/auth/register", "POST", {
    name: `Test Patient ${label}`,
    email,
    password: "123456",
  });
  return { token: result.data.token, user: result.data.user, email };
};

// Looks through the next 60 days for a day the doctor works that has a free slot.
// Returns { date: "YYYY-MM-DD", slot: "10:00 AM" } or null.
export const findFreeSlot = async (doctor, token) => {
  for (let dayOffset = 1; dayOffset <= 60; dayOffset++) {
    const candidate = new Date(Date.now() + dayOffset * ONE_DAY);
    if (!doctor.availableDays.includes(getDayName(candidate))) continue;

    const dateString = candidate.toISOString().slice(0, 10);
    const result = await callApi(
      `/doctors/${doctor._id}/slots?date=${dateString}`,
      "GET",
      null,
      token
    );
    const freeSlot = result.data.slots?.find((slot) => slot.isAvailable);
    if (freeSlot) return { date: dateString, slot: freeSlot.time };
  }
  return null;
};

// Finds a future date on which the doctor does NOT work (for a negative test)
export const findNonWorkingDate = (doctor) => {
  for (let dayOffset = 1; dayOffset <= 14; dayOffset++) {
    const candidate = new Date(Date.now() + dayOffset * ONE_DAY);
    if (!doctor.availableDays.includes(getDayName(candidate))) {
      return candidate.toISOString().slice(0, 10);
    }
  }
  return null;
};
