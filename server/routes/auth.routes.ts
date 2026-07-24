import express from "express";
import { Register, Login, GetUser } from "../controllers/auth.controller";
import authMiddleware from "../middleware/auth.middleware";

const router = express.Router();

router.post("/register", Register);
router.post("/login", Login);
router.get("/user", authMiddleware, GetUser);

export default router;