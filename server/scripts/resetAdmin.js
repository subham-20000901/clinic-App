// Run from the server folder: node scripts/resetAdmin.js
// Creates or resets the demo admin account (safe for local development).

import dotenv from "dotenv";
import mongoose from "mongoose";
import connectDB from "../config/db.js";
import User from "../models/User.js";

dotenv.config();

const ADMIN = {
  name: "Clinic Admin",
  email: "admin@clinic.com",
  password: "Admin@123",
  role: "admin",
};

const run = async () => {
  try {
    await connectDB();

    let user = await User.findOne({ email: ADMIN.email }).select("+password");
    if (!user) {
      user = new User(ADMIN);
      console.log("Admin user not found. Creating a new one...");
    } else {
      user.name = ADMIN.name;
      user.role = ADMIN.role;
      user.password = ADMIN.password; // will be hashed by the User model pre-save hook
      console.log("Admin user found. Resetting role/password...");
    }

    await user.save();
    console.log("Admin account is ready.");
    console.log(`Email: ${ADMIN.email}`);
    console.log(`Password: ${ADMIN.password}`);
  } catch (error) {
    console.error("Failed to reset admin:", error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.connection.close();
  }
};

run();
