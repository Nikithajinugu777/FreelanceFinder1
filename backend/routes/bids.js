const express = require("express");
const fs = require("fs");
const path = require("path");
const multer = require("multer");
const jwt = require("jsonwebtoken");
const nodemailer = require("nodemailer");
const Bid = require("../models/Bid");

const router = express.Router();

const Project = require("../models/Project");
const User = require("../models/User");

const JWT_SECRET = process.env.JWT_SECRET || "SECRET_KEY";

// Nodemailer transporter (uses env vars). Falls back to console log if not configured.
let transporter = null;
if (process.env.SMTP_HOST && process.env.SMTP_USER) {
  transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: process.env.SMTP_PORT ? Number(process.env.SMTP_PORT) : 587,
    secure: process.env.SMTP_SECURE === "true",
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS
    }
  });
} else {
  transporter = {
    sendMail: async (mailOptions) => {
      console.log("[Email simulated] To:", mailOptions.to);
      console.log("Subject:", mailOptions.subject);
      console.log(mailOptions.text || mailOptions.html);
      return Promise.resolve();
    }
  };
}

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
// Client accepts a bid (offers the job to freelancer)
router.post("/accept", async (req, res) => {
  try {
    const token = req.headers.authorization;
    if (!token) return res.status(401).json({ message: "No token provided" });
    const decoded = jwt.verify(token, JWT_SECRET);

    const { bidId, projectId } = req.body;

    const bid = await Bid.findById(bidId).populate("freelancerId", "name email");
    if (!bid) return res.status(404).json({ message: "Bid not found" });

    bid.clientAccepted = true;
    bid.status = "client_accepted";
    await bid.save();

    await Project.findByIdAndUpdate(projectId, { status: "assigned" });

    // notify freelancer by email
    const freelancer = bid.freelancerId;
    const mailOpts = {
      to: freelancer.email,
      subject: `Offer from client for project ${projectId}`,
      text: `Hello ${freelancer.name},\n\nA client has accepted your application for project ${projectId}. Please login to your account to accept the offer and start work.\n\nThanks,\nFreelanceFinder`
    };
    await transporter.sendMail(mailOpts);

    res.json({ message: "Client accepted offer, freelancer notified" });
  } catch (error) {
    console.error(error);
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

// Freelancer accepts client's offer (confirms and triggers escrow)
router.post("/freelancer/accept", async (req, res) => {
  try {
    const token = req.headers.authorization;
    if (!token) return res.status(401).json({ message: "No token provided" });
    const decoded = jwt.verify(token, JWT_SECRET);

    const { bidId, projectId } = req.body;
    const bid = await Bid.findById(bidId).populate("freelancerId", "name email").populate("projectId", "title clientId");
    if (!bid) return res.status(404).json({ message: "Bid not found" });

    // Ensure the requester is the freelancer
    if (String(bid.freelancerId._id) !== String(decoded.id)) {
      return res.status(403).json({ message: "Not authorized" });
    }

    bid.freelancerAccepted = true;
    bid.status = "freelancer_accepted";
    // simple escrow simulation
    bid.paymentStatus = "escrow";
    await bid.save();

    // update project status
    await Project.findByIdAndUpdate(projectId, { status: "in_progress" });

    // notify client by email
    // fetch client
    const project = bid.projectId;
    const client = await User.findById(project.clientId);
    const mailOpts = {
      to: client?.email || process.env.FALLBACK_NOTIFICATION_EMAIL,
      subject: `Freelancer accepted your offer for ${project.title}`,
      text: `Hello ${client?.name || 'Client'},\n\nThe freelancer ${bid.freelancerId.name} has accepted your offer for project "${project.title}". Funds are now held in escrow and work can commence.\n\nThanks,\nFreelanceFinder`
    };
    await transporter.sendMail(mailOpts);

    res.json({ message: "Freelancer accepted — payment moved to escrow", bid });
  } catch (error) {
    console.error(error);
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
