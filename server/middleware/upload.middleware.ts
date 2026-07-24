import multer from "multer";
import type { Request } from "express";
import cloudinaryStorage from "multer-storage-cloudinary";
import cloudinary from "../config/cloudinary";

const storage = cloudinaryStorage({
  cloudinary,
  params: async (_req: Request, file: Express.Multer.File) => ({
    folder: "ai-productivity-assistant/meetings",
    resource_type: "auto", // Supports audio, video, images, etc.
    public_id: `${Date.now()}-${file.originalname.split(".")[0]}`,
  }),
});

const fileFilter: multer.Options["fileFilter"] = (req, file, cb) => {
  const allowedMimeTypes = [
    "audio/mpeg", // mp3
    "audio/wav", // wav
    "audio/x-wav",
    "audio/mp4", // m4a
    "audio/x-m4a",
    "video/mp4", // mp4
    "video/quicktime", // mov
  ];

  if (allowedMimeTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error("Only audio and video files are allowed."));
  }
};

const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 50 * 1024 * 1024, // 50 MB
  },
});

export default upload;