const mongoose = require("mongoose");

const assignmentSchema = new mongoose.Schema(
  {
    complaint: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Complaint",
      required: true,
    },
    officer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    level: {
      type: String,
      enum: ["deptOfficer", "collegeOfficer", "sscOfficer"],
      required: true,
    },
    status: {
      type: String,
      enum: ["Created", "Active", "Reassigned", "Inactive"],
      default: "Created",
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Assignment", assignmentSchema);
