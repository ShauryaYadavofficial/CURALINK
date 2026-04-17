// server/models/Session.js
import mongoose from "mongoose";

const messageSchema = new mongoose.Schema({
  role: { type: String, enum: ["user", "assistant"] },
  content: String,
  sources: [
    {
      title: String,
      authors: [String],
      year: Number,
      platform: String,
      url: String,
      snippet: String,
    },
  ],
  trials: [
    {
      title: String,
      status: String,
      eligibility: String,
      location: String,
      contact: String,
    },
  ],
  timestamp: { type: Date, default: Date.now },
});

const sessionSchema = new mongoose.Schema({
  sessionId: { type: String, unique: true, required: true },
  patientContext: {
    name: String,
    disease: String,
    location: String,
  },
  messages: [messageSchema],
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
});

export default mongoose.model("Session", sessionSchema);