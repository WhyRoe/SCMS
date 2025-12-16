const mongoose = require("mongoose");
const { nanoid } = require("nanoid");

const complaintSchema = new mongoose.Schema(
  {
    referenceNumber: {
      type: String,
      required: true,
      unique: true,
      default: function refDefault() {
        return `SCMS-${Date.now()}-${nanoid(6)}`;
      },
    },
    title: { type: String, required: true },
    description: { type: String, required: true },
    assignedLevel: {
      type: String,
      enum: ["deptOfficer", "collegeOfficer", "sscOfficer"],
      default: null,
    },
    status: {
      type: String,
      enum: [
        "Submitted",
        "UnderReview",
        "AdditionalInfoRequired",
        "Escalated",
        "Resolved",
        "Closed",
      ],
      default: "Submitted",
    },
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    assignedOfficer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    submittedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Complaint", complaintSchema);
