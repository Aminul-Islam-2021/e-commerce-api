import multer from "multer";

export const errorMiddleware = (err, req, res, next) => {
  console.error(err);

  let statusCode = err.statusCode || 500;
  let message = err.message || "Internal server error";

  if (err instanceof multer.MulterError) {
    statusCode = 400;

    if (err.code === "LIMIT_FILE_SIZE") {
      message = "Image size exceeds the allowed limit.";
    } else if (err.code === "LIMIT_FILE_COUNT") {
      message = "Too many images uploaded.";
    } else {
      message = err.message;
    }
  }

  res.status(statusCode).json({
    success: false,
    message,
  });
};