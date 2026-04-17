import express from "express";
import Session from "../models/Session.js";

const router = express.Router();

// GET all sessions (for sidebar history)
router.get("/", async (_req, res) => {
  try {
    const sessions = await Session.find(
      {},
      { sessionId: 1, patientContext: 1, updatedAt: 1, createdAt: 1 }
    )
      .sort({ updatedAt: -1 })
      .limit(20);

    res.json(sessions);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET single session with full messages
router.get("/:sessionId", async (req, res) => {
  try {
    const session = await Session.findOne({
      sessionId: req.params.sessionId,
    });

    if (!session) {
      return res.status(404).json({ error: "Session not found" });
    }

    res.json(session);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE a session
router.delete("/:sessionId", async (req, res) => {
  try {
    await Session.deleteOne({ sessionId: req.params.sessionId });
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PATCH patient context update
router.patch("/:sessionId/context", async (req, res) => {
  try {
    const session = await Session.findOneAndUpdate(
      { sessionId: req.params.sessionId },
      {
        $set: {
          patientContext: req.body,
          updatedAt: new Date(),
        },
      },
      { new: true }
    );

    if (!session) {
      return res.status(404).json({ error: "Session not found" });
    }

    res.json(session.patientContext);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;