import express from "express";
import { generateAiSummary } from "../controllers/aiController.js";
import { protectRoute } from "../middleware/authMiddleware.js";
import { allowRoles } from "../middleware/roleMiddleware.js";

const router = express.Router();

// Staff/admin may use the AI summary feature
router.post(
  "/summary/:appointmentId",
  protectRoute,
  allowRoles("staff", "admin"),
  generateAiSummary
);

export default router;
