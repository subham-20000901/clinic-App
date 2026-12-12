// Small helpers for working with appointment dates.
// We always use UTC (midnight) so a date like "2026-12-15" never shifts to another day.

const DAY_NAMES = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];

// Turns text like "2026-12-15" into a Date at midnight UTC.
// Returns null if the text is not a real date (e.g. "hello" or "2026-02-31").
export const parseDateString = (dateString) => {
  // Must look like YYYY-MM-DD
  if (typeof dateString !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(dateString)) {
    return null;
  }

  const date = new Date(dateString + "T00:00:00.000Z");
  if (isNaN(date.getTime())) {
    return null;
  }

  // Catches dates like "2026-02-31" that JavaScript would quietly change to March
  if (date.toISOString().slice(0, 10) !== dateString) {
    return null;
  }

  return date;
};

// Returns "Monday", "Tuesday", etc. for a date
export const getDayName = (date) => {
  return DAY_NAMES[date.getUTCDay()];
};

// Returns today's date at midnight UTC
export const getTodayUTC = () => {
  const now = new Date();
  return new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate())
  );
};

// Turns a slot like "02:30 PM" into minutes after midnight (870).
// We need this to sort times correctly: as plain text "02:00 PM" would
// wrongly come before "09:00 AM".
export const timeToMinutes = (timeSlot) => {
  const match = /^(\d{1,2}):(\d{2}) (AM|PM)$/.exec(timeSlot);
  if (!match) return 0;

  let hours = Number(match[1]) % 12; // 12 AM becomes 0, 12 PM becomes 0 (+12 below)
  const minutes = Number(match[2]);
  if (match[3] === "PM") hours += 12;

  return hours * 60 + minutes;
};
