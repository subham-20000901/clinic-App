import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import http from "http";
import { Server } from "socket.io";
import connectDB from "./config/db.js";
import Appointment from "./models/Appointment.js";
import authRoutes from "./routes/authRoutes.js";
import doctorRoutes from "./routes/doctorRoutes.js";
import appointmentRoutes from "./routes/appointmentRoutes.js";
import staffRoutes from "./routes/staffRoutes.js";
import aiRoutes from "./routes/aiRoutes.js";
import adminRoutes from "./routes/adminRoutes.js";
import notificationRoutes from "./routes/notificationRoutes.js";
import waitlistRoutes from "./routes/waitlistRoutes.js";
import { setIO } from "./utils/socket.js";
import { startReminderScheduler } from "./utils/reminders.js";

// 1. Load the values from the .env file into process.env
dotenv.config();

// 2. Create the Express app
const app = express();

// 3. Middleware: small functions that run on every request BEFORE our routes
// cors: lets our React app (a different address) talk to this server.
// CLIENT_URL can hold several addresses separated by commas
// (for example your Vercel address and http://localhost:5173).
const allowedOrigins = (process.env.CLIENT_URL || "http://localhost:5173")
  .split(",")
  .map((url) => url.trim().replace(/\/$/, "")); // remove spaces and a trailing "/"
app.use(cors({ origin: allowedOrigins }));
// express.json: lets us read JSON data sent in the request body (req.body)
app.use(express.json());

// 4. A simple test route to check that the server is alive
app.get("/api/health", (req, res) => {
  res.json({ message: "Clinic API is running" });
});

// 5. Routes: every URL starting with /api/auth is handled by authRoutes
app.use("/api/auth", authRoutes);
app.use("/api/doctors", doctorRoutes);
app.use("/api/appointments", appointmentRoutes);
app.use("/api/staff", staffRoutes);
app.use("/api/ai", aiRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/notifications", notificationRoutes);
app.use("/api/waitlist", waitlistRoutes);

// 6. Connect to the database first, then start listening for requests
const PORT = process.env.PORT || 5000;

const startServer = async () => {
  await connectDB();

  // Wait until MongoDB has built the unique index that prevents double booking.
  // If it fails (for example, old duplicate data exists) we stop, because
  // running without this protection would be unsafe.
  try {
    // syncIndexes updates indexes to match the schema (including our partial unique index).
    // This also helps when upgrading from the old non-partial unique index.
    await Appointment.syncIndexes();
    console.log("Appointment indexes are ready");
  } catch (error) {
    console.error("Could not build the appointment index:", error.message);
    console.error("If you have old duplicate active appointments, remove duplicates or drop the old appointments index in MongoDB, then restart.");
    process.exit(1);
  }

  const server = http.createServer(app);
  const io = new Server(server, {
    cors: { origin: allowedOrigins, methods: ["GET", "POST", "PATCH", "PUT", "DELETE"] },
  });
  setIO(io);

  io.on("connection", (socket) => {
    // Clients can join a date room to receive queue updates for that day.
    socket.on("queue:join", (date) => {
      if (typeof date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(date)) {
        socket.join(`queue:${date}`);
      }
    });
    socket.on("queue:leave", (date) => {
      if (typeof date === "string") socket.leave(`queue:${date}`);
    });
  });

  startReminderScheduler();

  server.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
};

startServer();
