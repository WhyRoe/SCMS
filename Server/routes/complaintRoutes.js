const express = require("express");
const multer = require("multer");
const { nanoid } = require("nanoid");
const path = require("path");
const fs = require("fs");
const Complaint = require("../models/Complaint");
const Evidence = require("../models/Evidence");
const CaseHistory = require("../models/CaseHistory");
const Assignment = require("../models/Assignment");
const EscalationRule = require("../models/EscalationRule");
const Notification = require("../models/Notification");
const auth = require("../middleware/auth");

const router = express.Router();

const uploadDir = path.join(__dirname, "..", "uploads");
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDir),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    cb(null, `${Date.now()}-${nanoid(6)}${ext}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 },
});

function isActionOfficer(role) {
  return ["deptOfficer", "collegeOfficer", "sscOfficer"].includes(role);
}

function requireActionOfficer(req, res, next) {
  if (isActionOfficer(req.user.role)) return next();
  return res.status(403).json({ message: "Officer action requires Dept/College/SSC role" });
}

function requireStudent(req, res, next) {
  if (req.user.role === "student") return next();
  return res.status(403).json({ message: "Student role required" });
}

async function addHistory(complaintId, action, remarks, actor) {
  return CaseHistory.create({ complaint: complaintId, action, remarks, actor });
}

async function notifyUsers(userIds, complaintId, message) {
  if (!userIds || !userIds.length) return;
  const records = userIds.map((u) => ({
    user: u,
    complaint: complaintId,
    message,
    status: "Delivered",
    isRead: false,
  }));
  await Notification.insertMany(records);
}

router.post("/upload", auth, upload.single("file"), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: "No file uploaded" });
    }
    const record = await Evidence.create({
      fileName: req.file.originalname,
      fileType: req.file.mimetype,
      fileUrl: `/uploads/${req.file.filename}`,
      uploadedBy: req.user.id,
    });
    res.status(201).json({ evidenceId: record._id, url: record.fileUrl, fileName: record.fileName });
  } catch (err) {
    console.error("Upload evidence error:", err.message);
    res.status(500).json({ message: "Server error" });
  }
});

// Student submits complaint with optional evidence IDs
router.post("/", auth, requireStudent, async (req, res) => {
  try {
    const { title, description, evidenceIds = [], assignedLevel = "deptOfficer" } = req.body;
    if (!title || !description) {
      return res.status(400).json({ message: "Title and description are required" });
    }

    const complaint = await Complaint.create({
      title,
      description,
      student: req.user.id,
      assignedLevel,
      status: "Submitted",
    });

    if (evidenceIds.length) {
      await Evidence.updateMany({ _id: { $in: evidenceIds } }, { complaint: complaint._id });
    }

    await addHistory(complaint._id, "Submitted", "Complaint submitted", req.user.id);

    // Placeholder for assignment notification: create a generic notification to admin/officers
    await notifyUsers([], complaint._id, "New complaint submitted");

    res.status(201).json({ message: "Complaint submitted", complaint });
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({ message: "Duplicate reference number, please retry" });
    }
    console.error("Create complaint error:", err.message);
    res.status(500).json({ message: "Server error" });
  }
});

// Student own complaints
router.get("/mine", auth, async (req, res) => {
  try {
    const complaints = await Complaint.find({ student: req.user.id })
      .sort({ createdAt: -1 })
      .lean();
    const ids = complaints.map((c) => c._id);
    const [evidence, history] = await Promise.all([
      Evidence.find({ complaint: { $in: ids } }).lean(),
      CaseHistory.find({ complaint: { $in: ids } }).sort({ timestamp: 1 }).lean(),
    ]);
    const evidenceByComplaint = evidence.reduce((acc, ev) => {
      const cid = ev.complaint?.toString();
      if (!cid) return acc;
      acc[cid] = acc[cid] || [];
      acc[cid].push(ev);
      return acc;
    }, {});
    const historyByComplaint = history.reduce((acc, h) => {
      const cid = h.complaint?.toString();
      if (!cid) return acc;
      acc[cid] = acc[cid] || [];
      acc[cid].push(h);
      return acc;
    }, {});
    res.json(
      complaints.map((c) => ({
        ...c,
        evidence: evidenceByComplaint[c._id.toString()] || [],
        history: historyByComplaint[c._id.toString()] || [],
      }))
    );
  } catch (err) {
    console.error("Get complaints error:", err.message);
    res.status(500).json({ message: "Server error" });
  }
});

// Officer list complaints (filter by level if desired)
router.get("/", auth, requireActionOfficer, async (req, res) => {
  try {
    const complaints = await Complaint.find({})
      .populate("student", "name email role")
      .sort({ createdAt: -1 })
      .lean();
    res.json(complaints);
  } catch (err) {
    console.error("Officer list complaints error:", err.message);
    res.status(500).json({ message: "Server error" });
  }
});

// Complaint detail with evidence + history
router.get("/:id", auth, async (req, res) => {
  try {
    const complaint = await Complaint.findById(req.params.id)
      .populate("student", "name email role")
      .lean();
    if (!complaint) {
      return res.status(404).json({ message: "Complaint not found" });
    }
    const isOwner = complaint.student?._id?.toString() === req.user.id;
    if (!isOwner && !isActionOfficer(req.user.role)) {
      return res.status(403).json({ message: "Not authorized" });
    }
    const [evidence, history] = await Promise.all([
      Evidence.find({ complaint: complaint._id }).lean(),
      CaseHistory.find({ complaint: complaint._id })
        .populate("actor", "name role")
        .sort({ timestamp: 1 })
        .lean(),
    ]);
    res.json({ ...complaint, evidence, history });
  } catch (err) {
    console.error("Get complaint detail error:", err.message);
    res.status(500).json({ message: "Server error" });
  }
});

// Complaint status tracking
router.get("/:id/status", auth, async (req, res) => {
  try {
    const complaint = await Complaint.findById(req.params.id).lean();
    if (!complaint) return res.status(404).json({ message: "Complaint not found" });
    const isOwner = complaint.student?.toString() === req.user.id;
    if (!isOwner && !isActionOfficer(req.user.role)) {
      return res.status(403).json({ message: "Not authorized" });
    }
    const now = Date.now();
    const submitted = complaint.submittedAt || complaint.createdAt;
    const hoursSinceSubmit = Math.round((now - new Date(submitted).getTime()) / 36e5);
    res.json({
      status: complaint.status,
      referenceNumber: complaint.referenceNumber,
      sla: hoursSinceSubmit <= 48 ? "Within 48h" : "Delayed",
    });
  } catch (err) {
    console.error("Track status error:", err.message);
    res.status(500).json({ message: "Server error" });
  }
});

// Complaint history
router.get("/:id/history", auth, async (req, res) => {
  try {
    const complaint = await Complaint.findById(req.params.id).lean();
    if (!complaint) return res.status(404).json({ message: "Complaint not found" });
    const isOwner = complaint.student?.toString() === req.user.id;
    if (!isOwner && !isActionOfficer(req.user.role)) {
      return res.status(403).json({ message: "Not authorized" });
    }
    const history = await CaseHistory.find({ complaint: complaint._id })
      .populate("actor", "name role")
      .sort({ timestamp: 1 })
      .lean();
    res.json(history);
  } catch (err) {
    console.error("History error:", err.message);
    res.status(500).json({ message: "Server error" });
  }
});

// Officer requests additional info
router.post("/:id/request-info", auth, requireActionOfficer, async (req, res) => {
  try {
    const { message = "Please provide additional information" } = req.body;
    const complaint = await Complaint.findById(req.params.id);
    if (!complaint) return res.status(404).json({ message: "Complaint not found" });

    complaint.status = "AdditionalInfoRequired";
    await complaint.save();
    await addHistory(complaint._id, "RequestedInfo", message, req.user.id);
    await notifyUsers([complaint.student], complaint._id, message);
    res.json({ message: "Additional info requested", complaint });
  } catch (err) {
    console.error("Request info error:", err.message);
    res.status(500).json({ message: "Server error" });
  }
});

// Student provides additional info + optional evidence IDs
router.post("/:id/additional-info", auth, requireStudent, async (req, res) => {
  try {
    const { remarks = "Additional info provided", evidenceIds = [] } = req.body;
    const complaint = await Complaint.findById(req.params.id);
    if (!complaint) return res.status(404).json({ message: "Complaint not found" });
    if (complaint.student.toString() !== req.user.id) {
      return res.status(403).json({ message: "Not authorized" });
    }

    if (evidenceIds.length) {
      await Evidence.updateMany({ _id: { $in: evidenceIds } }, { complaint: complaint._id });
    }

    complaint.status = "UnderReview";
    await complaint.save();
    await addHistory(complaint._id, "InfoProvided", remarks, req.user.id);
    await notifyUsers([], complaint._id, "Student provided additional info");
    res.json({ message: "Additional info submitted", complaint });
  } catch (err) {
    console.error("Additional info error:", err.message);
    res.status(500).json({ message: "Server error" });
  }
});

// Escalate complaint per rule
router.post("/:id/escalate", auth, requireActionOfficer, async (req, res) => {
  try {
    const { remarks = "Escalated" } = req.body;
    const complaint = await Complaint.findById(req.params.id);
    if (!complaint) return res.status(404).json({ message: "Complaint not found" });

    const rule = await EscalationRule.findOne({ fromLevel: complaint.assignedLevel, isActive: true });
    const nextLevel = rule ? rule.toLevel : "sscOfficer";

    complaint.status = "Escalated";
    complaint.assignedLevel = nextLevel;
    await complaint.save();

    await addHistory(complaint._id, "Escalated", remarks, req.user.id);
    await notifyUsers([complaint.student], complaint._id, "Complaint escalated");
    res.json({ message: "Complaint escalated", complaint });
  } catch (err) {
    console.error("Escalate complaint error:", err.message);
    res.status(500).json({ message: "Server error" });
  }
});

// Resolve complaint
router.post("/:id/resolve", auth, requireActionOfficer, async (req, res) => {
  try {
    const { remarks = "Resolved" } = req.body;
    const complaint = await Complaint.findById(req.params.id);
    if (!complaint) return res.status(404).json({ message: "Complaint not found" });

    complaint.status = "Resolved";
    await complaint.save();
    await addHistory(complaint._id, "Resolved", remarks, req.user.id);
    await notifyUsers([complaint.student], complaint._id, "Complaint resolved");
    res.json({ message: "Complaint resolved", complaint });
  } catch (err) {
    console.error("Resolve complaint error:", err.message);
    res.status(500).json({ message: "Server error" });
  }
});

// Close complaint
router.post("/:id/close", auth, requireActionOfficer, async (req, res) => {
  try {
    const { remarks = "Closed" } = req.body;
    const complaint = await Complaint.findById(req.params.id);
    if (!complaint) return res.status(404).json({ message: "Complaint not found" });

    complaint.status = "Closed";
    await complaint.save();
    await addHistory(complaint._id, "Closed", remarks, req.user.id);
    await notifyUsers([complaint.student], complaint._id, "Case closed");
    res.json({ message: "Complaint closed", complaint });
  } catch (err) {
    console.error("Close complaint error:", err.message);
    res.status(500).json({ message: "Server error" });
  }
});

module.exports = router;
