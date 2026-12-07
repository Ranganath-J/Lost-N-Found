// Centralized Express error handler so all API errors share { message } format
function errorHandler(err, req, res, next) {
  console.error(err);

  // Handle Multer upload errors (e.g., file exceeds 5 MB limit)
  if (err.code === "LIMIT_FILE_SIZE") {
    return res.status(400).json({ message: "Image must be 5 MB or smaller" });
  }

  // Handle Mongoose validation errors cleanly
  if (err.name === "ValidationError") {
    const firstError = Object.values(err.errors)[0];
    return res
      .status(400)
      .json({ message: firstError ? firstError.message : "Validation failed" });
  }

  // Handle invalid MongoDB ObjectId values
  if (err.name === "CastError") {
    return res.status(404).json({ message: "Resource not found" });
  }

  const statusCode = err.statusCode || 500;
  const message = err.message || "Server error";

  res.status(statusCode).json({ message });
}

module.exports = errorHandler;
