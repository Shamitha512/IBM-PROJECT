import { Router } from "express";
import authMiddleware from "../middleware/auth.middleware";
import { chatWithBot } from "../controllers/ai.controller";

const router = Router();

router.post("/chat", authMiddleware, chatWithBot);

export default router;
