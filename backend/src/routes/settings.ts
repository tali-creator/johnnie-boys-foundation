import { Router } from "express";
import { getSettings, updateSettings } from "../controllers/settings";
import { authenticateAdmin } from "../middleware/auth";
import { validate } from "../middleware/validate";
import { settingsSchema } from "../types/validation";

const router = Router();

// Public - read only
router.get("/", getSettings);

// Admin - write
router.put("/", authenticateAdmin, validate(settingsSchema), updateSettings);

export default router;
