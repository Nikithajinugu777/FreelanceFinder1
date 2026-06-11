const express = require("express");
const mongoose = require("mongoose");
const Project = require("../models/Project");

const router = express.Router();

// ADD PROJECT (Client)
router.post("/add-project", async (req, res) => {
  try {
    const { title, description, budget, clientId } = req.body;
    
    console.log("=== CREATE PROJECT REQUEST ===");
    console.log("Received data:", JSON.stringify({ title, description, budget, clientId }, null, 2));

    if (!title || !description || !budget || !clientId) {
      console.log("Missing fields detected");
      return res.status(400).json({ message: "Missing required fields" });
    }

    if (!mongoose.Types.ObjectId.isValid(clientId)) {
      return res.status(400).json({ message: "Invalid client ID" });
    }

    console.log("Creating project object...");
    const project = new Project({
      title,
      description,
      budget: Number(budget),
      clientId
    });

    console.log("Saving to database...");
    await project.save();
    console.log("Project saved successfully!");
    res.status(201).json({ message: "Project added successfully" });

  } catch (error) {
    console.error("Error creating project:", error);
    res.status(500).json({ message: "Server error", error: error.message });
  }
});

// GET ALL PROJECTS (Freelancer)
router.get("/projects", async (req, res) => {
  try {
    console.log("Fetching all projects");
    const projects = await Project.find()
      .populate("clientId", "name")
      .lean();

    console.log("Found projects:", projects.length);
    res.json(projects);
  } catch (error) {
    console.error("Error fetching projects:", error);
    res.status(500).json({ message: "Server error", error: error.message });
  }
});

// DELETE PROJECT (Client)
router.delete("/projects/:id", async (req, res) => {
  try {
    const { id } = req.params;
    
    console.log("=== DELETE PROJECT REQUEST ===");
    console.log("Project ID:", id);

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: "Invalid project ID" });
    }

    const project = await Project.findByIdAndDelete(id);
    
    if (!project) {
      return res.status(404).json({ message: "Project not found" });
    }

    console.log("Project deleted successfully!");
    res.json({ message: "Project deleted successfully" });

  } catch (error) {
    console.error("Error deleting project:", error);
    res.status(500).json({ message: "Server error", error: error.message });
  }
});

module.exports = router;
