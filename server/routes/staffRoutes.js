import express from "express";
import {
  getDashboardStats,
  getDailyAppointments,
  updateAppointmentStatus,
  getPatientDetails,
  saveMedicalNotes,
} from "../controllers/staffController.js";
import { protectRoute } from "../middleware/authMiddleware.js";
import { allowRoles } from "../middleware/roleMiddleware.js";

const router = express.Router();

// Staff routes are for clinic staff and admins.
// router.use runs these two checkpoints before every route below.
router.use(protectRoute, allowRoles("staff", "admin"));

router.get("/stats", getDashboardStats);
router.get("/appointments", getDailyAppointments);
router.patch("/appointments/:id/status", updateAppointmentStatus);
router.patch("/appointments/:id/notes", saveMedicalNotes);
router.get("/patients/:id", getPatientDetails);

export default router;
