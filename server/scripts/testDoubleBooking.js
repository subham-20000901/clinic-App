// Run with:  npm run test:booking
// (the server must be running, and you must have run "npm run seed")
//
// What it does:
//  1. Creates two dummy patients
//  2. Finds a free slot of a doctor
//  3. Sends SIX booking requests for that SAME slot at the SAME moment
//  4. Checks that exactly ONE succeeded and the others were rejected

import {
  API_URL,
  callApi,
  createTestPatient,
  findFreeSlot,
} from "./testHelpers.js";

const runTest = async () => {
  const patientOne = await createTestPatient("race1");
  const patientTwo = await createTestPatient("race2");

  const doctorsResult = await callApi("/doctors", "GET", null, patientOne.token);
  const doctor = doctorsResult.data.doctors[0];
  console.log(`Testing with ${doctor.name}`);

  const free = await findFreeSlot(doctor, patientOne.token);
  if (!free) {
    console.log("No free slot found in the next 60 days.");
    return;
  }
  console.log(`Slot: ${free.date} at ${free.slot}`);
  console.log("Sending 6 booking requests at the same moment...\n");

  // Promise.all starts all six requests together, without waiting for each other
  const requests = [];
  for (let i = 0; i < 6; i++) {
    const token = i % 2 === 0 ? patientOne.token : patientTwo.token;
    requests.push(
      callApi(
        "/appointments",
        "POST",
        { doctorId: doctor._id, appointmentDate: free.date, timeSlot: free.slot },
        token
      )
    );
  }
  const results = await Promise.all(requests);

  results.forEach((result, index) => {
    console.log(`Request ${index + 1}: ${result.status} - ${result.data.message}`);
  });

  const successCount = results.filter((r) => r.status === 201).length;
  const conflictCount = results.filter((r) => r.status === 409).length;

  console.log(`\nSucceeded: ${successCount}, Rejected (409): ${conflictCount}`);
  if (successCount === 1 && conflictCount === 5) {
    console.log("PASS: only one booking was saved. Double booking is prevented.");
  } else {
    console.log("FAIL: something is wrong. Is the unique index created?");
    process.exitCode = 1;
  }
};

runTest().catch((error) => {
  console.error("Test could not run:", error.message);
  console.error("Is the server running on", API_URL, "?");
  process.exitCode = 1;
});
