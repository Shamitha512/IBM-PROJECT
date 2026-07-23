import express from "express";
import { Register, Login,GetUser } from "../controllers/auth.controller";

const router = express.Router();

router.post("/register", Register);
router.post("/login", Login);
router.get("/user", GetUser);

export default router;