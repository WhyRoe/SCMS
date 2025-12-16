const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    password_hash: { type: String, required: true },
    role: {
      type: String,
      enum: ["student", "deptOfficer", "collegeOfficer", "sscOfficer", "admin"],
      default: "student",
    },
    status: {
      type: String,
      enum: ["PendingCreation", "Active", "Locked", "Inactive"],
      default: "Active",
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("User", userSchema);
