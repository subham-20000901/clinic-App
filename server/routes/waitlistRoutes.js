import express from "express";
import { protectRoute } from "../middleware/authMiddleware.js";
import { allowRoles } from "../middleware/roleMiddleware.js";
import { joinWaitlist, getMyWaitlist, cancelWaitlistEntry, getWaitlistAdmin } from "../controllers/waitlistController.js";

const router = express.Router();
router.use(protectRoute);

router.post("/", allowRoles("patient"), joinWaitlist);
router.get("/my", allowRoles("patient"), getMyWaitlist);
router.patch("/:id/cancel", allowRoles("patient"), cancelWaitlistEntry);
router.get("/", allowRoles("admin", "staff"), getWaitlistAdmin);

export default router;
