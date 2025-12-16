const express = require("express");
const bcrypt = require("bcryptjs");
const User = require("../models/User");
const auth = require("../middleware/auth");

const router = express.Router();

function requireAdmin(req, res, next) {
  if (req.user.role === "admin") return next();
  return res.status(403).json({ message: "Admin role required" });
}

// List users
router.get("/", auth, requireAdmin, async (req, res) => {
  try {
    const users = await User.find({}).select("-password_hash").lean();
    res.json(users);
  } catch (err) {
    console.error("List users error:", err.message);
    res.status(500).json({ message: "Server error" });
  }
});

// Add user
router.post("/", auth, requireAdmin, async (req, res) => {
  try {
    const { name, email, password, role = "student", status = "Active" } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({ message: "Name, email, password required" });
    }
    const existing = await User.findOne({ email });
    if (existing) return res.status(400).json({ message: "Email already in use" });
    const hash = await bcrypt.hash(password, 10);
    const user = await User.create({ name, email, password_hash: hash, role, status });
    res.status(201).json({ id: user._id, name: user.name, email: user.email, role: user.role });
  } catch (err) {
    console.error("Create user error:", err.message);
    res.status(500).json({ message: "Server error" });
  }
});

// Update / disable user
router.patch("/:id", auth, requireAdmin, async (req, res) => {
  try {
    const { name, role, status } = req.body;
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ message: "User not found" });
    if (name) user.name = name;
    if (role) user.role = role;
    if (status) user.status = status;
    await user.save();
    res.json({ id: user._id, name: user.name, email: user.email, role: user.role, status: user.status });
  } catch (err) {
    console.error("Update user error:", err.message);
    res.status(500).json({ message: "Server error" });
  }
});

module.exports = router;
