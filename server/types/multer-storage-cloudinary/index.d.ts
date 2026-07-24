declare module "multer-storage-cloudinary" {
  import type { StorageEngine } from "multer";

  type StorageParams =
    | Record<string, unknown>
    | ((req: any, file: Express.Multer.File) => Promise<Record<string, unknown>> | Record<string, unknown>);

  interface CloudinaryStorageOptions {
    cloudinary: unknown;
    params?: StorageParams;
    folder?: string | ((req: any, file: Express.Multer.File) => string | Promise<string>);
    filename?: string | ((req: any, file: Express.Multer.File) => string | Promise<string>);
    transformation?: unknown;
    type?: string;
    format?: string;
    allowedFormats?: string[];
  }

  export default function cloudinaryStorage(options: CloudinaryStorageOptions): StorageEngine;
}
