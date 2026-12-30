import { Router } from "express";
import { submitEnrollment, listEnrollments, updateEnrollmentStatus } from "../controllers/enroll";
import { authenticateAdmin } from "../middleware/auth";
import { validate } from "../middleware/validate";
import { enrollmentSchema, statusUpdateSchema } from "../types/validation";
import { formLimiter } from "../middleware/rateLimiter";

const router = Router();

// Public (rate limited)
router.post("/", formLimiter, validate(enrollmentSchema), submitEnrollment);

// Admin
router.get("/", authenticateAdmin, listEnrollments);
router.patch("/:id/status", authenticateAdmin, validate(statusUpdateSchema), updateEnrollmentStatus);

export default router;
