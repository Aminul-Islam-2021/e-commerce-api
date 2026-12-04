import multer from "multer";
import path from "path";
import fs from "fs";
import crypto from "crypto";

const TEMP_DIR = path.resolve("uploads/temp");

fs.mkdirSync(TEMP_DIR, { recursive: true });

const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, TEMP_DIR);
    },

    filename: (req, file, cb) => {
        const uniqueName = `${crypto.randomUUID()}${path.extname(file.originalname).toLowerCase()}`;

        cb(null, uniqueName);
    }
});

const fileFilter = (req, file, cb) => {
    const allowedTypes = [
        "image/jpeg",
        "image/png",
        "image/webp",
        "image/avif",
        "image/tiff"
    ];

    if (!allowedTypes.includes(file.mimetype)) {
        return cb(new Error("Only supported image files are allowed."));
    }

    cb(null, true);
};

const upload = multer({
    storage,
    fileFilter,

    limits: {
        fileSize: Number(process.env.MAX_IMAGE_SIZE) || 5 * 1024 * 1024,
        files: 15,
        fields: 30,
        parts: 45
    }
});

export const uploadSingle = (fieldName = "image") => upload.single(fieldName);

export const uploadMultiple = (fieldName = "images", maxCount = 10) =>
    upload.array(fieldName, maxCount);

export const uploadFields = fields => upload.fields(fields);
