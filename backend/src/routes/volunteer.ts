import { Router } from "express";
import { submitVolunteer, listVolunteers, updateVolunteerStatus } from "../controllers/volunteer";
import { authenticateAdmin } from "../middleware/auth";
import { validate } from "../middleware/validate";
import { volunteerSchema, statusUpdateSchema } from "../types/validation";
import { formLimiter } from "../middleware/rateLimiter";

const router = Router();

// Public (rate limited)
router.post("/", formLimiter, validate(volunteerSchema), submitVolunteer);

// Admin
router.get("/", authenticateAdmin, listVolunteers);
router.patch("/:id/status", authenticateAdmin, validate(statusUpdateSchema), updateVolunteerStatus);

export default router;
