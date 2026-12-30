import { Router } from "express";
import { listTeam, listAllTeam, getTeamMember, createTeamMember, updateTeamMember, deleteTeamMember } from "../controllers/team";
import { authenticateAdmin } from "../middleware/auth";
import { validate } from "../middleware/validate";
import { teamMemberSchema, teamMemberUpdateSchema } from "../types/validation";

const router = Router();

// Public
router.get("/", listTeam);

// Admin
router.get("/all", authenticateAdmin, listAllTeam); // includes inactive; before /:id
router.get("/:id", authenticateAdmin, getTeamMember);
router.post("/", authenticateAdmin, validate(teamMemberSchema), createTeamMember);
router.put("/:id", authenticateAdmin, validate(teamMemberUpdateSchema), updateTeamMember);
router.delete("/:id", authenticateAdmin, deleteTeamMember);

export default router;
