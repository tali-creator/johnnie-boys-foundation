import { Router } from "express";
import { trackPageView } from "../controllers/analytics";
import { validate } from "../middleware/validate";
import { trackSchema } from "../types/validation";
import { trackLimiter } from "../middleware/rateLimiter";

const router = Router();

router.post("/", trackLimiter, validate(trackSchema), trackPageView);

export default router;
