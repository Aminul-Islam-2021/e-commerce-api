import multer from "multer";

export const errorMiddleware = (
  err,
  req,
  res,
  next
) => {
  console.error(err);

  let statusCode = err.statusCode || 500;
  let message = err.message || "Internal server error";

  if (err instanceof multer.MulterError) {
    statusCode = 400;

    const multerMessages = {
      LIMIT_FILE_SIZE: "Image exceeds maximum file size",
      LIMIT_FILE_COUNT: "Too many images uploaded",
      LIMIT_UNEXPECTED_FILE: "Unexpected image field",
      LIMIT_PART_COUNT: "Too many multipart fields",
    };

    message =
      multerMessages[err.code] || err.message;
  }

  if (err.name === "ValidationError") {
    statusCode = 400;
    message = err.message;
  }

  if (err.code === 11000) {
    statusCode = 409;
    message = "Duplicate database value";
  }

  if (err.name === "CastError") {
    statusCode = 400;
    message = "Invalid resource ID";
  }

  res.status(statusCode).json({
    success: false,
    message,
    ...(process.env.NODE_ENV === "development" && {
      stack: err.stack,
    }),
  });
};