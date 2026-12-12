import express from "express";
import {
  bookAppointment,
  getMyAppointments,
  getAppointmentById,
} from "../controllers/appointmentController.js";
import { protectRoute } from "../middleware/authMiddleware.js";
import { allowRoles } from "../middleware/roleMiddleware.js";

const router = express.Router();

// Only patients book appointments and see "their" list
router.post("/", protectRoute, allowRoles("patient"), bookAppointment);
router.get("/my", protectRoute, allowRoles("patient"), getMyAppointments);

// IMPORTANT: "/my" must come BEFORE "/:id".
// Otherwise Express would treat the word "my" as an id.
router.get("/:id", protectRoute, getAppointmentById);

export default router;
