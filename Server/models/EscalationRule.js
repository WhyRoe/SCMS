const mongoose = require("mongoose");

const escalationRuleSchema = new mongoose.Schema(
  {
    fromLevel: {
      type: String,
      enum: ["deptOfficer", "collegeOfficer", "sscOfficer"],
      required: true,
    },
    toLevel: {
      type: String,
      enum: ["deptOfficer", "collegeOfficer", "sscOfficer"],
      required: true,
    },
    slaHours: { type: Number, default: 48 },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model("EscalationRule", escalationRuleSchema);
