const jwt = require("jsonwebtoken");
const User = require("../models/User");

// Sign a 7-day JWT containing the user's MongoDB _id
function generateToken(userId) {
  return jwt.sign({ id: userId }, process.env.JWT_SECRET, {
    expiresIn: "7d",
  });
}

// Strip sensitive fields before sending user data to the client
function formatUser(user) {
  return {
    _id: user._id,
    name: user.name,
    email: user.email,
    phone: user.phone || "",
    createdAt: user.createdAt,
  };
}

// POST /api/auth/register
async function register(req, res, next) {
  try {
    const { name, email, password, phone } = req.body;

    if (!name || !email || !password) {
      return res
        .status(400)
        .json({ message: "Name, email, and password are required" });
    }

    const cleanEmail = String(email).trim().toLowerCase();
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(cleanEmail)) {
      return res.status(400).json({ message: "Please enter a valid email" });
    }

    // Optional college domain restriction (configured via ALLOWED_EMAIL_DOMAIN)
    const allowedDomain = (process.env.ALLOWED_EMAIL_DOMAIN || "")
      .trim()
      .toLowerCase();
    if (allowedDomain && !cleanEmail.endsWith(`@${allowedDomain}`)) {
      return res.status(400).json({
        message: `Please use your college email ending with @${allowedDomain}`,
      });
    }

    if (String(password).length < 6) {
      return res
        .status(400)
        .json({ message: "Password must be at least 6 characters" });
    }

    const existingUser = await User.findOne({ email: cleanEmail });
    if (existingUser) {
      return res
        .status(400)
        .json({ message: "An account with this email already exists" });
    }

    const user = await User.create({
      name: String(name).trim(),
      email: cleanEmail,
      password: String(password),
      phone: phone ? String(phone).trim() : "",
    });

    const token = generateToken(user._id);
    res.status(201).json({ token, user: formatUser(user) });
  } catch (error) {
    next(error);
  }
}

// POST /api/auth/login
async function login(req, res, next) {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res
        .status(400)
        .json({ message: "Email and password are required" });
    }

    const cleanEmail = String(email).trim().toLowerCase();
    // Password has select: false on the schema, so opt in explicitly here
    const user = await User.findOne({ email: cleanEmail }).select("+password");

    if (!user || !(await user.comparePassword(String(password)))) {
      return res.status(401).json({ message: "Invalid email or password" });
    }

    const token = generateToken(user._id);
    res.json({ token, user: formatUser(user) });
  } catch (error) {
    next(error);
  }
}

// GET /api/auth/me
async function getMe(req, res) {
  res.json({ user: formatUser(req.user) });
}

module.exports = { register, login, getMe };
