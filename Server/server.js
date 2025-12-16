const express = require("express");
const path = require("path");
const fs = require("fs");
const mongoose = require("mongoose");
const cors = require("cors");
const morgan = require("morgan");
const dotenv = require("dotenv");
const Complaint = require("./models/Complaint");

dotenv.config();

const authRoutes = require("./routes/authRoutes");
const complaintRoutes = require("./routes/complaintRoutes");
const notificationRoutes = require("./routes/notificationRoutes");
const userRoutes = require("./routes/userRoutes");

const app = express();

// Middleware
app.use(cors());
app.use(express.json());
app.use(morgan("dev"));
const uploadsDir = path.join(__dirname, "uploads");
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}
app.use("/uploads", express.static(uploadsDir));

// Routes
app.use("/api/auth", authRoutes);
app.use("/api/complaints", complaintRoutes);
app.use("/api/notifications", notificationRoutes);
app.use("/api/users", userRoutes);

// Root route
app.get("/", (req, res) => {
  res.send("SCMS API is running");
});

const PORT = process.env.PORT || 5000;

mongoose
  .connect(process.env.MONGO_URI, { dbName: "scms" })
  .then(async () => {
    console.log("ƒo. Connected to MongoDB");

    // Backfill reference numbers for legacy complaints missing one to avoid unique null errors.
    const missing = await Complaint.find({
      $or: [{ referenceNumber: { $exists: false } }, { referenceNumber: null }],
    }).lean();
    for (const doc of missing) {
      const ref = `SCMS-${Date.now()}-${doc._id.toString().slice(-6)}-${Math.random()
        .toString(36)
        .slice(2, 6)}`;
      await Complaint.updateOne({ _id: doc._id }, { $set: { referenceNumber: ref } });
    }

    app.listen(PORT, () => {
      console.log(`ƒo. Server running on http://localhost:${PORT}`);
    });
  })
  .catch((err) => {
    console.error("ƒ?O MongoDB connection error:", err.message);
    process.exit(1);
  });
