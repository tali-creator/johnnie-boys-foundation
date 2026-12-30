import { Router } from "express";
import { listPrograms, listAllPrograms, getProgramBySlug, createProgram, updateProgram, deleteProgram } from "../controllers/programs";
import { authenticateAdmin } from "../middleware/auth";
import { validate } from "../middleware/validate";
import { programSchema, programUpdateSchema } from "../types/validation";

const router = Router();

// Public
router.get("/", listPrograms);
// Admin: includes inactive programs (must be registered before /:slug)
router.get("/all", authenticateAdmin, listAllPrograms);
router.get("/:slug", getProgramBySlug);

// Admin
router.post("/", authenticateAdmin, validate(programSchema), createProgram);
router.put("/:id", authenticateAdmin, validate(programUpdateSchema), updateProgram);
router.delete("/:id", authenticateAdmin, deleteProgram);

export default router;
