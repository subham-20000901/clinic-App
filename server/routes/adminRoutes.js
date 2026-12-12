import express from "express";
import {
  getAdminOverview,
  getAllUsers,
  createStaffUser,
  updateUserRole,
  getAllDoctorsAdmin,
  createDoctorAdmin,
  updateDoctorAdmin,
  deleteDoctorAdmin,
  getAllAppointmentsAdmin,
  getAuditLogs,
  getClinicSettings,
  updateClinicSettings,
  getDoctorAnalytics,
} from "../controllers/adminController.js";
import { protectRoute } from "../middleware/authMiddleware.js";
import { allowRoles } from "../middleware/roleMiddleware.js";

const router = express.Router();
router.use(protectRoute, allowRoles("admin"));

router.get("/overview", getAdminOverview);
router.get("/users", getAllUsers);
router.post("/users", createStaffUser);
router.patch("/users/:id/role", updateUserRole);

router.get("/doctors", getAllDoctorsAdmin);
router.post("/doctors", createDoctorAdmin);
router.put("/doctors/:id", updateDoctorAdmin);
router.delete("/doctors/:id", deleteDoctorAdmin);

router.get("/appointments", getAllAppointmentsAdmin);
router.get("/analytics/doctors", getDoctorAnalytics);
router.get("/audit-logs", getAuditLogs);

router.get("/settings", getClinicSettings);
router.put("/settings", updateClinicSettings);

export default router;
