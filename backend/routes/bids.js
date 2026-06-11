const express = require("express");
const fs = require("fs");
const path = require("path");
const multer = require("multer");
const Bid = require("../models/Bid");

const router = express.Router();

const Project = require("../models/Project");

const uploadsDir = path.join(__dirname, "..", "uploads");
fs.mkdirSync(uploadsDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadsDir),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    const base = path.basename(file.originalname, ext).replace(/[^a-z0-9-_]/gi, "");
    cb(null, `${base}-${Date.now()}${ext}`);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowed = [".pdf", ".doc", ".docx"];
    const ext = path.extname(file.originalname).toLowerCase();
    if (!allowed.includes(ext)) {
      return cb(new Error("Only PDF/DOC/DOCX resumes are allowed"));
    }
    cb(null, true);
  }
});

// Accept freelancer
router.post("/accept", async (req, res) => {
  try {
    const { bidId, projectId } = req.body;

    await Bid.findByIdAndUpdate(bidId, { status: "accepted" });
    await Project.findByIdAndUpdate(projectId, { status: "assigned" });

    res.json({ message: "Freelancer accepted" });
  } catch (error) {
    res.status(500).json({ message: "Server error" });
  }
});

// Reject freelancer
router.post("/reject", async (req, res) => {
  try {
    const { bidId } = req.body;

    await Bid.findByIdAndUpdate(bidId, { status: "rejected" });

    res.json({ message: "Freelancer rejected" });
  } catch (error) {
    res.status(500).json({ message: "Server error" });
  }
});


// Apply for project
router.post("/apply", upload.single("resume"), async (req, res) => {
  try {
    const { projectId, freelancerId, coverLetter, expectedBudget, availability } = req.body;

    if (!req.file) {
      return res.status(400).json({ message: "Resume is required" });
    }

    if (!projectId || !freelancerId || !coverLetter || !expectedBudget || !availability) {
      return res.status(400).json({ message: "Missing fields" });
    }

    const existing = await Bid.findOne({ projectId, freelancerId });
    if (existing) {
      return res.status(409).json({ message: "Already applied" });
    }

    const bid = new Bid({
      projectId,
      freelancerId,
      coverLetter,
      expectedBudget: Number(expectedBudget),
      availability,
      resumeUrl: `/uploads/${req.file.filename}`
    });

    await bid.save();
    res.status(201).json({ message: "Applied successfully" });

  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error" });
  }
});

// Get bids for a freelancer (Freelancer view)
router.get("/freelancer/:freelancerId", async (req, res) => {
  try {
    const bids = await Bid.find({ freelancerId: req.params.freelancerId })
      .populate("projectId", "title status budget");

    res.json(bids);
  } catch (error) {
    res.status(500).json({ message: "Server error" });
  }
});



// Get bids for a project (Client view)
router.get("/project/:projectId", async (req, res) => {
  try {
    const bids = await Bid.find({ projectId: req.params.projectId })
      .populate("freelancerId", "name email");

    res.json(bids);
  } catch (error) {
    res.status(500).json({ message: "Server error" });
  }
});



module.exports = router;
