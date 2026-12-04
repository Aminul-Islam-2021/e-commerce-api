import multer from "multer";
import fs from "fs";
import path from "path";
import crypto from "crypto";

const TEMP_DIR = path.resolve("uploads/temp");

fs.mkdirSync(TEMP_DIR, { recursive: true });

const storage = multer.diskStorage({
  destination: TEMP_DIR,

  filename: (req, file, cb) => {
    cb(
      null,
      `${crypto.randomUUID()}${path.extname(file.originalname).toLowerCase()}`
    );
  },
});

const upload = multer({
  storage,

  limits: {
    fileSize: 5 * 1024 * 1024,
    files: 15,
    fields: 20,
    parts: 35,
  },

  fileFilter: (req, file, cb) => {
    const allowed = [
      "image/jpeg",
      "image/png",
      "image/webp",
      "image/avif",
    ];

    if (!allowed.includes(file.mimetype)) {
      return cb(new Error("Unsupported image type"));
    }

    cb(null, true);
  },
});

export const uploadImages = upload.array("images", 10);

export const uploadImage = upload.single("image");







import fs from "fs/promises";

const cleanupUploadedFiles = async (req) => {
  const files = [
    ...(req.file ? [req.file] : []),
    ...(Array.isArray(req.files) ? req.files : []),
    ...(
      req.files && !Array.isArray(req.files)
        ? Object.values(req.files).flat()
        : []
    ),
  ];

  await Promise.allSettled(
    files.map(async (file) => {
      if (file?.path) {
        await fs.unlink(file.path);
      }
    })
  );
};

const wrapUpload = (middleware) => {
  return (req, res, next) => {
    middleware(req, res, async (error) => {
      if (error) {
        await cleanupUploadedFiles(req);
        return next(error);
      }

      next();
    });
  };
};


export const uploadImage = wrapUpload(
  upload.single("image")
);

export const uploadImages = wrapUpload(
  upload.array("images", 10)
);



