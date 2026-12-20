import { Router } from "express";
import { login, register, getProfile } from "../controllers/auth";
import { authenticateAdmin } from "../middleware/auth";
import { validate } from "../middleware/validate";
import { loginSchema } from "../types/validation";
import { loginLimiter } from "../middleware/rateLimiter";

const router = Router();

router.post("/login", loginLimiter, validate(loginSchema), login);
router.post("/register", authenticateAdmin, register);
router.get("/profile", authenticateAdmin, getProfile);

export default router;
