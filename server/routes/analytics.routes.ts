import { Router } from "express";
import { getAnalytics, logManualActivity } from "../controllers/analytics.controller";
import authMiddleware from "../middleware/auth.middleware";

const router = Router();

router.get("/", authMiddleware, getAnalytics);
router.post("/log", authMiddleware, logManualActivity);

export default router;
