const mongoose = require("mongoose");

const caseHistorySchema = new mongoose.Schema(
  {
    complaint: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Complaint",
      required: true,
    },
    action: {
      type: String,
      enum: [
        "Submitted",
        "Reviewed",
        "RequestedInfo",
        "InfoProvided",
        "Escalated",
        "Resolved",
        "Closed",
      ],
      required: true,
    },
    remarks: { type: String, default: "" },
    actor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
  },
  { timestamps: { createdAt: "timestamp", updatedAt: false } }
);

module.exports = mongoose.model("CaseHistory", caseHistorySchema);
