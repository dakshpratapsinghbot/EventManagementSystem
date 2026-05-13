const express = require("express");
const User = require("../models/User");
const { createToken, requireAuth } = require("../middleware/auth");

const router = express.Router();

function normalizeRole(role) {
  return role === "admin" ? "admin" : "user";
}

router.post("/signup", async (req, res) => {
  const { name, email, password, role, adminCode } = req.body;
  const safeRole = normalizeRole(role);

  if (!name || !email || !password) {
    return res.status(400).json({ message: "Name, email, and password are required." });
  }

  if (password.length < 6) {
    return res.status(400).json({ message: "Password must be at least 6 characters." });
  }

  if (safeRole === "admin") {
    const configuredCode = process.env.ADMIN_SIGNUP_CODE || "admin123";
    if (adminCode !== configuredCode) {
      return res.status(403).json({ message: "Enter the correct admin signup code." });
    }
  }

  try {
    const existingUser = await User.findOne({ email: email.toLowerCase().trim() });
    if (existingUser) {
      return res.status(409).json({ message: "An account already exists with this email." });
    }

    const user = new User({
      name,
      email,
      role: safeRole,
    });
    user.setPassword(password);
    await user.save();

    res.status(201).json({
      token: createToken(user),
      user: user.toSafeJSON(),
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Could not create your account." });
  }
});

router.post("/login", async (req, res) => {
  const { email, password, role } = req.body;
  const safeRole = normalizeRole(role);

  if (!email || !password) {
    return res.status(400).json({ message: "Email and password are required." });
  }

  try {
    const user = await User.findOne({ email: email.toLowerCase().trim(), role: safeRole });
    if (!user || !user.validatePassword(password)) {
      return res.status(401).json({ message: "Invalid email, password, or account type." });
    }

    res.json({
      token: createToken(user),
      user: user.toSafeJSON(),
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Could not log you in." });
  }
});

router.get("/me", requireAuth, (req, res) => {
  res.json({ user: req.user.toSafeJSON() });
});

module.exports = router;
