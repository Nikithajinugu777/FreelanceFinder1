const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const path = require("path");
const multer = require("multer");
const User = require("../models/User");

const router = express.Router();
const JWT_SECRET = process.env.JWT_SECRET || "SECRET_KEY";

// Multer setup for avatar uploads
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, path.join(__dirname, "..", "uploads", "avatars"));
  },
  filename: function (req, file, cb) {
    const ext = path.extname(file.originalname);
    cb(null, `${Date.now()}${ext}`);
  }
});
const upload = multer({ storage });

/* REGISTER */
router.post("/register", async (req, res) => {
  try {
    const { name, email, password, role } = req.body;

    if (!name || !email || !password || !role) {
      return res.json({ message: "Missing fields" });
    }

    const exists = await User.findOne({ email });
    if (exists) {
      return res.json({ message: "User already exists" });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const user = new User({
      name,
      email,
      password: hashedPassword,
      role
    });

    await user.save();
    res.json({ message: "Registered successfully" });

  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
});

/* LOGIN */
router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email });
    if (!user) return res.json({ message: "Invalid credentials" });

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) return res.json({ message: "Invalid credentials" });

    const token = jwt.sign(
      { id: user._id, role: user.role },
      JWT_SECRET,
      { expiresIn: "1h" }
    );

    res.json({
      token,
      user: {
        id: user._id,
        name: user.name,
        role: user.role,
        profileComplete: user.profileComplete || false,
        profileCompletePercent: user.profileCompletePercent || 0,
        yearsOfExperience: user.yearsOfExperience,
        skills: user.skills,
        avatar: user.avatar,
        location: user.location,
        availability: user.availability,
        bio: user.bio
      }
    });

  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
});

/* UPDATE PROFILE */
router.put("/profile", async (req, res) => {
  try {
    const token = req.headers.authorization;
    if (!token) return res.status(401).json({ message: "No token provided" });

    const decoded = jwt.verify(token, JWT_SECRET);
    const { yearsOfExperience, skills, location, availability, bio } = req.body;

    // normalize skills: accept array or comma-separated string
    let skillsArr = [];
    if (Array.isArray(skills)) skillsArr = skills;
    else if (typeof skills === "string" && skills.trim().length) {
      skillsArr = skills.split(",").map(s => s.trim()).filter(Boolean);
    }

    const updated = {
      yearsOfExperience,
      skills: skillsArr,
      location,
      availability,
      bio
    };

    // compute profile completeness percent
    const fields = [yearsOfExperience, skillsArr.length ? skillsArr : null, location, availability, bio];
    const filled = fields.filter(f => f && (Array.isArray(f) ? f.length > 0 : String(f).trim().length > 0)).length;
    const percent = Math.round((filled / fields.length) * 100);
    updated.profileCompletePercent = percent;
    updated.profileComplete = percent >= 60; // consider profile complete if >=60%

    const user = await User.findByIdAndUpdate(
      decoded.id,
      updated,
      { new: true }
    );

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    res.json({
      message: "Profile updated successfully",
      user: {
        id: user._id,
        name: user.name,
        role: user.role,
        profileComplete: user.profileComplete,
        profileCompletePercent: user.profileCompletePercent,
        yearsOfExperience: user.yearsOfExperience,
        skills: user.skills,
        avatar: user.avatar,
        location: user.location,
        availability: user.availability,
        bio: user.bio
      }
    });
  } catch (err) {
    console.error("Profile update error:", err);
    res.status(500).json({ message: "Server error" });
  }
});

/* UPLOAD AVATAR */
router.post("/profile/avatar", upload.single("avatar"), async (req, res) => {
  try {
    const token = req.headers.authorization;
    if (!token) return res.status(401).json({ message: "No token provided" });

    const decoded = jwt.verify(token, JWT_SECRET);
    if (!req.file) return res.status(400).json({ message: "No file uploaded" });

    const avatarPath = `/uploads/avatars/${req.file.filename}`;

    const user = await User.findByIdAndUpdate(
      decoded.id,
      { avatar: avatarPath },
      { new: true }
    );

    if (!user) return res.status(404).json({ message: "User not found" });

    res.json({ message: "Avatar uploaded", avatar: avatarPath, user: {
      id: user._id,
      name: user.name,
      avatar: user.avatar,
      profileCompletePercent: user.profileCompletePercent,
      profileComplete: user.profileComplete
    }});
  } catch (err) {
    console.error("Avatar upload error:", err);
    res.status(500).json({ message: "Server error" });
  }
});

module.exports = router;
