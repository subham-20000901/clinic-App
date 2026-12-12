// Run this once with:  npm run seed
// It adds demo doctors, one demo staff account and one demo patient.
// It is safe to run many times: it skips things that already exist
// and never deletes your other data.

import dotenv from "dotenv";
import mongoose from "mongoose";
import connectDB from "./config/db.js";
import User from "./models/User.js";
import Doctor from "./models/Doctor.js";
import { defaultDoctors } from "./utils/defaultDoctors.js";

dotenv.config();

// Demo admin login (for development only - dummy data)
const demoAdmin = {
  name: "Clinic Admin",
  email: "admin@clinic.com",
  password: "Admin@123",
  role: "admin",
};

// Demo staff login (for development only - dummy data)
const demoStaff = {
  name: "Clinic Staff",
  email: "staff@clinic.com",
  password: "Staff@123",
  role: "staff",
};

// Demo patient so you can log in as a patient without registering (dummy data)
const demoPatient = {
  name: "Rahul Demo",
  email: "patient@clinic.com",
  password: "Patient@123",
  role: "patient",
};

const demoDoctors = defaultDoctors;

const seedData = async () => {
  try {
    await connectDB();

    // 1. Admin account (create only if it does not exist yet)
    const existingAdmin = await User.findOne({ email: demoAdmin.email });
    if (existingAdmin) {
      console.log("Admin account already exists, skipping");
    } else {
      await User.create(demoAdmin);
      console.log(`Admin account created: ${demoAdmin.email} / ${demoAdmin.password}`);
    }

    // 2. Staff account (create only if it does not exist yet)
    const existingStaff = await User.findOne({ email: demoStaff.email });
    if (existingStaff) {
      console.log("Staff account already exists, skipping");
    } else {
      // User.create triggers the password hashing in User.js
      await User.create(demoStaff);
      console.log(`Staff account created: ${demoStaff.email} / ${demoStaff.password}`);
    }

    // 3. Demo patient
    const existingPatient = await User.findOne({ email: demoPatient.email });
    if (existingPatient) {
      console.log("Demo patient already exists, skipping");
    } else {
      await User.create(demoPatient);
      console.log(`Demo patient created: ${demoPatient.email} / ${demoPatient.password}`);
    }

    // 3. Doctors (create only the ones that do not exist yet)
    for (const doctorData of demoDoctors) {
      const existingDoctor = await Doctor.findOne({ name: doctorData.name });
      if (existingDoctor) {
        console.log(`${doctorData.name} already exists, skipping`);
      } else {
        await Doctor.create(doctorData);
        console.log(`Doctor created: ${doctorData.name}`);
      }
    }

    console.log("Seeding finished");
  } catch (error) {
    console.error("Seeding failed:", error.message);
  } finally {
    // Close the database connection so the script can exit
    await mongoose.connection.close();
  }
};

seedData();
