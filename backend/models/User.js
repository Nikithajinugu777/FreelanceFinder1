const mongoose = require("mongoose");

const userSchema = new mongoose.Schema({
  name: String,
  email: { type: String, unique: true },
  password: String,
  role: { type: String, enum: ["client", "freelancer"] },
  
  // Profile fields
  profileComplete: { type: Boolean, default: false },
  profileCompletePercent: { type: Number, default: 0 },
  yearsOfExperience: String,
  skills: [String],
  avatar: String,
  location: String,
  availability: String,
  bio: String
});

module.exports = mongoose.model("User", userSchema);
