import { Router } from "express";
import {
  listInitiatives,
  getInitiativeBySlug,
  getInitiativeById,
  createInitiative,
  updateInitiative,
  deleteInitiative,
} from "../controllers/initiatives";
import { authenticateAdmin } from "../middleware/auth";
import { validate } from "../middleware/validate";
import { initiativeSchema, initiativeUpdateSchema } from "../types/validation";

const router = Router();

// Public
router.get("/", listInitiatives);
router.get("/:slug", getInitiativeBySlug);

// Admin
router.get("/admin/:id", authenticateAdmin, getInitiativeById);
router.post(
  "/",
  authenticateAdmin,
  validate(initiativeSchema),
  createInitiative
);
router.put("/:id", authenticateAdmin, validate(initiativeUpdateSchema), updateInitiative);
router.delete("/:id", authenticateAdmin, deleteInitiative);

export default router;
