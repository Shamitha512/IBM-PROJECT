import { Router } from "express";
import authMiddleware from "../middleware/auth.middleware";
import { chatWithBot, generateSchedule, deconstructTask } from "../controllers/ai.controller";

const router = Router();

router.post("/chat", authMiddleware, chatWithBot);
router.post("/schedule", authMiddleware, generateSchedule);
router.post("/deconstruct", authMiddleware, deconstructTask);

export default router;
