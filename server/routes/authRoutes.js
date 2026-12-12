import express from "express";
import {
  registerUser,
  loginUser,
  getCurrentUser,
} from "../controllers/authController.js";
import { protectRoute } from "../middleware/authMiddleware.js";

const router = express.Router();

// Public routes (no login needed)
router.post("/register", registerUser);
router.post("/login", loginUser);

// Private route (login needed): protectRoute runs first, then getCurrentUser
router.get("/me", protectRoute, getCurrentUser);

export default router;
