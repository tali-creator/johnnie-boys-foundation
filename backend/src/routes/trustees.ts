import { Router } from "express";
import { listTrustees, createTrustee, updateTrustee, deleteTrustee } from "../controllers/trustees";
import { authenticateAdmin } from "../middleware/auth";
import { validate } from "../middleware/validate";
import { trusteeSchema, trusteeUpdateSchema } from "../types/validation";

const router = Router();

// Public
router.get("/", listTrustees);

// Admin
router.post("/", authenticateAdmin, validate(trusteeSchema), createTrustee);
router.put("/:id", authenticateAdmin, validate(trusteeUpdateSchema), updateTrustee);
router.delete("/:id", authenticateAdmin, deleteTrustee);

export default router;
