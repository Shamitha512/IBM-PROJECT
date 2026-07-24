import multer from "multer";
import type { Request } from "express";
import cloudinaryStorage from "multer-storage-cloudinary";
import cloudinary from "../config/cloudinary";
import path from "path";
import fs from "fs";

// Determine if Cloudinary has valid credentials configured
const isCloudinaryConfigured = (() => {
  const url = process.env.CLOUDINARY_URL;
  if (!url) return false;
  if (url.includes("<") || url.includes(">") || url.includes("cloudinary://key:secret")) return false;
  return true;
})();

let storage: multer.StorageEngine;

if (isCloudinaryConfigured) {
  storage = cloudinaryStorage({
    cloudinary,
    params: async (_req: Request, file: Express.Multer.File) => ({
      folder: "ai-productivity-assistant/meetings",
      resource_type: "auto", // Supports audio, video, images, etc.
      public_id: `${Date.now()}-${file.originalname.split(".")[0]}`,
    }),
  });
} else {
  const uploadsDir = path.join(__dirname, "../uploads");
  if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true });
  }

  storage = multer.diskStorage({
    destination: (_req, _file, cb) => {
      cb(null, uploadsDir);
    },
    filename: (_req, file, cb) => {
      cb(null, `${Date.now()}-${file.originalname}`);
    },
  });
}

const fileFilter: multer.Options["fileFilter"] = (req, file, cb) => {
  const allowedMimeTypes = [
    "audio/mpeg", // mp3
    "audio/wav", // wav
    "audio/x-wav",
    "audio/mp4", // m4a
    "audio/x-m4a",
    "audio/webm",
    "audio/ogg",
    "audio/flac",
    "audio/x-flac",
    "audio/aac",
    "audio/x-aac",
    "video/mp4", // mp4
    "video/quicktime", // mov
    "video/x-matroska", // mkv
    "video/mkv",
    "video/webm", // webm
    "video/ogg",
  ];

  const allowedExtensions = [
    ".mp3", ".wav", ".m4a", ".mp4", ".mov", ".mkv", ".webm", ".ogg", ".flac", ".aac"
  ];

  const fileExt = file.originalname ? file.originalname.substring(file.originalname.lastIndexOf(".")).toLowerCase() : "";

  if (allowedMimeTypes.includes(file.mimetype) || allowedExtensions.includes(fileExt)) {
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