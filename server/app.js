const path = require("path");
const express = require("express");
const cors = require("cors");
const authRoutes = require("./routes/authRoutes");
const postRoutes = require("./routes/postRoutes");
const errorHandler = require("./middleware/errorHandler");

const app = express();

// Allow requests only from the configured frontend URL
app.use(
  cors({
    origin: process.env.CLIENT_URL || "http://localhost:5173",
  })
);

// Parse incoming JSON request bodies
app.use(express.json());

// Serve locally saved fallback images and demo seed images
app.use("/uploads", express.static(path.join(__dirname, "uploads")));
app.use(
  "/seed-images",
  express.static(path.join(__dirname, "public", "seed-images"))
);

// Simple health-check route to verify the server is running
app.get("/api/health", (req, res) => {
  res.json({ ok: true });
});

// API routes
app.use("/api/auth", authRoutes);
app.use("/api/posts", postRoutes);

// Return 404 in the standard { message } format for unknown API routes
app.use((req, res) => {
  res.status(404).json({ message: "Route not found" });
});

// Must be registered last so Express forwards errors here
app.use(errorHandler);

module.exports = app;
