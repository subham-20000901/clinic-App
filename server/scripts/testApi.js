// Run with:  npm run test:api
// (the server must be running, and you must have run "npm run seed")
//
// This script walks through the whole backend like a real user would
// and prints PASS or FAIL for each check.
// It creates a few dummy "Test Patient" users and one appointment each run.

import {
  API_URL,
  callApi,
  createTestPatient,
  findFreeSlot,
  findNonWorkingDate,
} from "./testHelpers.js";

let passed = 0;
let failed = 0;

// Records one check
const check = (name, condition, details = "") => {
  if (condition) {
    passed++;
    console.log(`  PASS  ${name}`);
  } else {
    failed++;
    console.log(`  FAIL  ${name} ${details}`);
  }
};

const section = (title) => console.log(`\n${title}`);

const runTests = async () => {
  console.log(`Testing the API at ${API_URL}`);

  // ---------- Server ----------
  section("Server");
  const health = await callApi("/health");
  check("health check answers 200", health.status === 200);

  // ---------- Authentication ----------
  section("Authentication");
  const patientOne = await createTestPatient("one");
  const patientTwo = await createTestPatient("two");
  check("patient registration works", !!patientOne.token && patientOne.user.role === "patient");

  const sneaky = await callApi("/auth/register", "POST", {
    name: "Sneaky",
    email: `sneaky.${Date.now()}@test.com`,
    password: "123456",
    role: "staff",
  });
  check("cannot register as staff by sending role:staff", sneaky.data.user?.role === "patient");

  const duplicate = await callApi("/auth/register", "POST", {
    name: "Copy",
    email: patientOne.email,
    password: "123456",
  });
  check("duplicate email is rejected (400)", duplicate.status === 400);

  const shortPassword = await callApi("/auth/register", "POST", {
    name: "Short",
    email: `short.${Date.now()}@test.com`,
    password: "123",
  });
  check("short password is rejected (400)", shortPassword.status === 400);

  const wrongLogin = await callApi("/auth/login", "POST", {
    email: patientOne.email,
    password: "wrong-password",
  });
  check("wrong password gives 401", wrongLogin.status === 401);

  const goodLogin = await callApi("/auth/login", "POST", {
    email: patientOne.email,
    password: "123456",
  });
  check("correct login gives a token", goodLogin.status === 200 && !!goodLogin.data.token);

  const meWithoutToken = await callApi("/auth/me");
  check("/auth/me without token gives 401", meWithoutToken.status === 401);

  const meWithToken = await callApi("/auth/me", "GET", null, patientOne.token);
  check("/auth/me with token returns the user", meWithToken.status === 200 && meWithToken.data.user.email === patientOne.email);

  const staffLogin = await callApi("/auth/login", "POST", {
    email: "staff@clinic.com",
    password: "Staff@123",
  });
  if (staffLogin.status !== 200) {
    console.log("\nCould not log in as the demo staff user. Did you run 'npm run seed'?");
    failed++;
    return;
  }
  const staffToken = staffLogin.data.token;
  check("demo staff can log in", staffLogin.data.user.role === "staff");

  // ---------- Doctors ----------
  section("Doctors");
  const noTokenDoctors = await callApi("/doctors");
  check("doctor list needs login (401)", noTokenDoctors.status === 401);

  const doctorsResult = await callApi("/doctors", "GET", null, patientOne.token);
  const doctors = doctorsResult.data.doctors || [];
  check("patient can see the doctors", doctorsResult.status === 200 && doctors.length > 0);
  if (doctors.length === 0) {
    console.log("No doctors found. Run 'npm run seed' first.");
    return;
  }
  const doctor = doctors[0];

  const patientAddsDoctor = await callApi("/doctors", "POST", { name: "X" }, patientOne.token);
  check("patient cannot add a doctor (403)", patientAddsDoctor.status === 403);

  const staffBadDoctor = await callApi("/doctors", "POST", {}, staffToken);
  check("staff adding an empty doctor gets 400", staffBadDoctor.status === 400);

  // ---------- Booking ----------
  section("Booking");
  const free = await findFreeSlot(doctor, patientOne.token);
  check("found a free slot to test with", !!free);
  if (!free) return;

  const booking = await callApi(
    "/appointments",
    "POST",
    { doctorId: doctor._id, appointmentDate: free.date, timeSlot: free.slot },
    patientOne.token
  );
  check("patient can book the slot (201)", booking.status === 201);
  const appointmentId = booking.data.appointment?._id;

  const secondBooking = await callApi(
    "/appointments",
    "POST",
    { doctorId: doctor._id, appointmentDate: free.date, timeSlot: free.slot },
    patientTwo.token
  );
  check("second patient cannot book the same slot (409)", secondBooking.status === 409);

  const slotsAfter = await callApi(
    `/doctors/${doctor._id}/slots?date=${free.date}`,
    "GET",
    null,
    patientTwo.token
  );
  const bookedSlot = slotsAfter.data.slots?.find((slot) => slot.time === free.slot);
  check("booked slot now shows as unavailable", bookedSlot && bookedSlot.isAvailable === false);

  const nonWorkingDate = findNonWorkingDate(doctor);
  const offDay = await callApi(
    "/appointments",
    "POST",
    { doctorId: doctor._id, appointmentDate: nonWorkingDate, timeSlot: free.slot },
    patientTwo.token
  );
  check("cannot book on a day the doctor does not work (400)", offDay.status === 400);

  const wrongSlot = await callApi(
    "/appointments",
    "POST",
    { doctorId: doctor._id, appointmentDate: free.date, timeSlot: "7:00 AM" },
    patientTwo.token
  );
  check("cannot book a slot that does not exist (400)", wrongSlot.status === 400);

  const pastDate = await callApi(
    "/appointments",
    "POST",
    { doctorId: doctor._id, appointmentDate: "2020-01-01", timeSlot: free.slot },
    patientTwo.token
  );
  check("cannot book in the past (400)", pastDate.status === 400);

  const fakeDate = await callApi(
    "/appointments",
    "POST",
    { doctorId: doctor._id, appointmentDate: "2030-02-31", timeSlot: free.slot },
    patientTwo.token
  );
  check("impossible date is rejected (400)", fakeDate.status === 400);

  const badDoctorId = await callApi(
    "/appointments",
    "POST",
    { doctorId: "abc", appointmentDate: free.date, timeSlot: free.slot },
    patientTwo.token
  );
  check("invalid doctor id is rejected (400)", badDoctorId.status === 400);

  const staffBooks = await callApi(
    "/appointments",
    "POST",
    { doctorId: doctor._id, appointmentDate: free.date, timeSlot: free.slot },
    staffToken
  );
  check("staff cannot book as a patient (403)", staffBooks.status === 403);

  // ---------- Patient views ----------
  section("Patient views");
  const mine = await callApi("/appointments/my", "GET", null, patientOne.token);
  const upcoming = mine.data.upcoming || [];
  const mineItem = upcoming.find((item) => item._id === appointmentId);
  check("booking appears in 'upcoming'", !!mineItem);
  check("doctor name is filled in (populate works)", mineItem?.doctorId?.name === doctor.name);
  check("patient does not receive medicalNotes", mineItem && !("medicalNotes" in mineItem));

  const ownDetails = await callApi(`/appointments/${appointmentId}`, "GET", null, patientOne.token);
  check("owner can open the appointment", ownDetails.status === 200);

  const otherDetails = await callApi(`/appointments/${appointmentId}`, "GET", null, patientTwo.token);
  check("another patient cannot open it (403)", otherDetails.status === 403);

  const badId = await callApi("/appointments/not-an-id", "GET", null, patientOne.token);
  check("invalid appointment id gives 400", badId.status === 400);

  const unknownId = await callApi("/appointments/000000000000000000000000", "GET", null, patientOne.token);
  check("unknown appointment id gives 404", unknownId.status === 404);

  // ---------- Staff features ----------
  section("Staff features");
  const patientStats = await callApi(`/staff/stats?date=${free.date}`, "GET", null, patientOne.token);
  check("patient cannot use staff routes (403)", patientStats.status === 403);

  const anonymousStats = await callApi(`/staff/stats?date=${free.date}`);
  check("staff routes need login (401)", anonymousStats.status === 401);

  const stats = await callApi(`/staff/stats?date=${free.date}`, "GET", null, staffToken);
  check("staff can see statistics", stats.status === 200 && stats.data.stats.total >= 1 && stats.data.stats.waiting >= 1);

  const badDate = await callApi("/staff/stats?date=hello", "GET", null, staffToken);
  check("invalid date gives 400", badDate.status === 400);

  const queue = await callApi(`/staff/appointments?date=${free.date}`, "GET", null, staffToken);
  const queueItem = (queue.data.appointments || []).find((item) => item._id === appointmentId);
  check("appointment is in the daily queue", !!queueItem);
  check("queue shows the patient's name", queueItem?.patientId?.name === patientOne.user.name);

  const badStatus = await callApi(
    `/staff/appointments/${appointmentId}/status`,
    "PATCH",
    { status: "Flying" },
    staffToken
  );
  check("invalid status is rejected (400)", badStatus.status === 400);

  const goodStatus = await callApi(
    `/staff/appointments/${appointmentId}/status`,
    "PATCH",
    { status: "Checked In" },
    staffToken
  );
  check("staff can change the status", goodStatus.status === 200 && goodStatus.data.appointment.status === "Checked In");

  const statsAfter = await callApi(`/staff/stats?date=${free.date}`, "GET", null, staffToken);
  check("statistics change after the status change", statsAfter.data.stats.checkedIn >= 1);

  const patientDetails = await callApi(`/staff/patients/${patientOne.user.id}`, "GET", null, staffToken);
  check(
    "staff can open patient details",
    patientDetails.status === 200 && patientDetails.data.appointments.length >= 1
  );

  const patientOpensPatient = await callApi(`/staff/patients/${patientOne.user.id}`, "GET", null, patientOne.token);
  check("patient cannot open patient details (403)", patientOpensPatient.status === 403);

  // ---------- Medical notes ----------
  section("Medical notes");
  const notesText =
    "Patient has been experiencing headaches for three days. Reports difficulty sleeping and has a previous history of migraines.";

  const savedNotes = await callApi(
    `/staff/appointments/${appointmentId}/notes`,
    "PATCH",
    { medicalNotes: notesText },
    staffToken
  );
  check("staff can save notes", savedNotes.status === 200 && savedNotes.data.appointment.medicalNotes === notesText);

  const tooLong = await callApi(
    `/staff/appointments/${appointmentId}/notes`,
    "PATCH",
    { medicalNotes: "a".repeat(5001) },
    staffToken
  );
  check("notes over 5000 characters are rejected (400)", tooLong.status === 400);

  const patientSees = await callApi(`/appointments/${appointmentId}`, "GET", null, patientOne.token);
  check("patient still cannot see the notes", patientSees.status === 200 && !("medicalNotes" in patientSees.data.appointment));

  const staffSees = await callApi(`/appointments/${appointmentId}`, "GET", null, staffToken);
  check("staff can read the notes", staffSees.data.appointment?.medicalNotes === notesText);

  // ---------- AI summary ----------
  section("AI summary (Gemini)");
  const emptyNotes = await callApi(`/ai/summary/${appointmentId}`, "POST", { medicalNotes: "   " }, staffToken);
  check("AI refuses empty notes (400)", emptyNotes.status === 400);

  const patientAi = await callApi(`/ai/summary/${appointmentId}`, "POST", { medicalNotes: notesText }, patientOne.token);
  check("patient cannot use the AI route (403)", patientAi.status === 403);

  const ai = await callApi(`/ai/summary/${appointmentId}`, "POST", { medicalNotes: notesText }, staffToken);
  if (ai.status === 200) {
    check("AI returned a summary", !!ai.data.appointment.aiSummary);
    console.log(`        Summary: ${ai.data.appointment.aiSummary}`);
  } else {
    // Without a working Gemini key the API must fail politely, not crash
    check(
      "AI failure is handled politely (no crash)",
      [429, 500, 502].includes(ai.status) && typeof ai.data.message === "string"
    );
    console.log(`        AI not available: ${ai.data.message}`);
    const afterFail = await callApi(`/appointments/${appointmentId}`, "GET", null, staffToken);
    check("notes are still saved when the AI fails", afterFail.data.appointment?.medicalNotes === notesText);
  }

  // ---------- Result ----------
  console.log(`\nResult: ${passed} passed, ${failed} failed`);
  if (failed > 0) process.exitCode = 1;
};

runTests().catch((error) => {
  console.error("\nThe test could not run:", error.message);
  console.error("Is the server running on", API_URL, "?");
  process.exitCode = 1;
});
