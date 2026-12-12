import express from "express";
import {
  getDoctors,
  getDoctorById,
  getDoctorSlots,
  createDoctor,
} from "../controllers/doctorController.js";
import { protectRoute } from "../middleware/authMiddleware.js";
import { allowRoles } from "../middleware/roleMiddleware.js";

const router = express.Router();

// Public: doctor list for landing page/booking discovery (no sensitive data)
router.get("/", getDoctors);

// Protected: details/slots require login
router.get("/:id", protectRoute, getDoctorById);
router.get("/:id/slots", protectRoute, getDoctorSlots);

// Staff/admin can add a doctor: protectRoute -> allowRoles -> createDoctor
router.post("/", protectRoute, allowRoles("staff", "admin"), createDoctor);

export default router;
