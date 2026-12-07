const jwt = require("jsonwebtoken");
const User = require("../models/User");

// Extract and verify JWT from "Authorization: Bearer <token>"
async function verifyToken(req) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return null;
  }

  const token = authHeader.split(" ")[1];
  if (!token) return null;

  const decoded = jwt.verify(token, process.env.JWT_SECRET);
  const user = await User.findById(decoded.id).select("-password");
  return user;
}

// Required auth middleware: blocks unauthenticated requests with 401
async function protect(req, res, next) {
  try {
    const user = await verifyToken(req);
    if (!user) {
      return res.status(401).json({ message: "Not authorized, please log in" });
    }
    req.user = user;
    next();
  } catch (error) {
    return res.status(401).json({ message: "Invalid or expired token" });
  }
}

// Optional auth middleware: attaches req.user if logged in, otherwise continues
async function optionalAuth(req, res, next) {
  try {
    const user = await verifyToken(req);
    if (user) {
      req.user = user;
    }
  } catch (error) {
    // Ignore invalid tokens on public routes and treat request as guest
  }
  next();
}

module.exports = { protect, optionalAuth };
