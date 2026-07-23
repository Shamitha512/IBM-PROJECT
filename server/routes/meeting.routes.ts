import { Router } from "express";
import {
  uploadMeeting,
  getMeetings,
  getMeetingById,
  deleteMeeting,
} from "../controllers/meeting.controller";
import authMiddleware from "../middleware/auth.middleware";
import upload from "../middleware/upload.middleware";

const router = Router();

// Upload Meeting
router.post(
  "/",
  authMiddleware,
  upload.single("meeting"),
  uploadMeeting
);

// Get All Meetings
router.get("/", authMiddleware, getMeetings);

// Get Meeting By ID
router.get("/:id", authMiddleware, getMeetingById);

// Delete Meeting
router.delete("/:id", authMiddleware, deleteMeeting);

export default router;