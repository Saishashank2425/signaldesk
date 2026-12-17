import express from "express";
import mongoose from "mongoose";
import { priorities, statuses, nextStatus } from "./src/rules.js";

const schema = new mongoose.Schema({
  title: { type: String, required: true, trim: true, maxLength: 100 },
  service: { type: String, required: true, trim: true, maxLength: 40 },
  priority: { type: String, required: true, enum: priorities },
  status: { type: String, enum: statuses, default: "Open" },
  resolution: { type: String, default: "", maxLength: 300 }
}, { timestamps: true });

export const Incident = mongoose.model("Incident", schema);
export const app = express();
app.use(express.json({ limit: "8kb" }));
app.use(express.static("dist"));

app.get("/api/incidents", async (req, res) => {
  const incidents = await Incident.find().sort({ createdAt: -1 });
  res.json(incidents);
});

app.post("/api/incidents", async (req, res) => {
  const { title, service, priority } = req.body ?? {};
  if (typeof title !== "string" || typeof service !== "string" || !priorities.includes(priority)) {
    return res.status(400).json({ error: "Enter a title, service and valid priority." });
  }
  const incident = await Incident.create({ title, service, priority });
  res.status(201).json(incident);
});

app.patch("/api/incidents/:id", async (req, res) => {
  const { id } = req.params;
  if (!mongoose.isObjectIdOrHexString(id)) {
    return res.status(400).json({ error: "Invalid incident ID." });
  }
  const incident = await Incident.findById(id);
  if (!incident) return res.status(404).json({ error: "Incident not found." });

  const { status, resolution } = req.body ?? {};
  if (!status || status !== nextStatus[incident.status]) {
    return res.status(409).json({ error: "Invalid status change. Refresh the board." });
  }
  if (status === "Resolved" && (typeof resolution !== "string" || !resolution.trim())) {
    return res.status(400).json({ error: "Describe what fixed the issue." });
  }

  // Check the old status again in case someone else updated this incident.
  const updated = await Incident.findOneAndUpdate(
    { _id: id, status: incident.status },
    { status, resolution: status === "Resolved" ? resolution.trim() : "" },
    { returnDocument: "after", runValidators: true }
  );
  if (!updated) return res.status(409).json({ error: "Incident changed. Refresh the board." });
  res.json(updated);
});

app.use((error, req, res, next) => {
  if (error.name === "ValidationError") {
    return res.status(400).json({ error: "Check for blank fields or text exceeding the length limit." });
  }
  if (error.status === 400 || error.status === 413) {
    return res.status(error.status).json({ error: "Invalid or oversized JSON." });
  }
  res.status(500).json({ error: "Unable to access incidents. Try again." });
});
