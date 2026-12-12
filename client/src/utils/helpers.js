// Small helper functions used in many places.

// The statuses an appointment can have (same list as the backend)
export const APPOINTMENT_STATUSES = [
  "Waiting",
  "Checked In",
  "Completed",
  "Cancelled",
];

// Gets a readable message out of an Axios error
export const getErrorMessage = (error) => {
  // No response at all = the server is off or unreachable
  if (!error.response) {
    return "Cannot connect to the server. Please check that the backend is running.";
  }
  return error.response.data?.message || "Something went wrong. Please try again.";
};

// Today's date as "YYYY-MM-DD" in the user's own time zone
// (used for the date picker and as the default dashboard date)
export const getTodayString = () => {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

// Shows a date from the backend as "15 Dec 2026".
// The backend stores dates at midnight UTC, so we format in UTC too,
// otherwise some time zones would show the wrong day.
export const formatDate = (dateValue) => {
  return new Date(dateValue).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
};

// Where each type of user lands after login
export const getHomePath = (role) => {
  if (role === "admin") return "/admin";
  if (role === "staff") return "/staff";
  return "/patient";
};

export const formatDateTime = (value) => {
  if (!value) return "";
  return new Date(value).toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
};
