const mongoose = require("mongoose");

const bidSchema = new mongoose.Schema({
  projectId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Project",
    required: true
  },
  freelancerId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true
  },
  coverLetter: {
    type: String,
    required: true
  },
  expectedBudget: {
    type: Number,
    required: true
  },
  availability: {
    type: String,
    required: true
  },
  resumeUrl: {
    type: String,
    required: true
  },
  status: {
    type: String,
    default: "pending",
    enum: ["pending", "shortlisted", "client_accepted", "freelancer_accepted", "accepted", "rejected"]
  },
  clientAccepted: { type: Boolean, default: false },
  freelancerAccepted: { type: Boolean, default: false },
  paymentStatus: { type: String, default: "none", enum: ["none", "escrow", "released", "failed"] },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

module.exports = mongoose.model("Bid", bidSchema);
