const express = require("express");
const Event = require("../models/Event");
const { requireAuth, requireRole } = require("../middleware/auth");

const router = express.Router();

router.get("/", async (req, res) => {
  try {
    const events = await Event.find().sort({ date: 1 });
    res.json(events);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Failed to fetch events." });
  }
});

router.post("/", requireAuth, requireRole("admin"), async (req, res) => {
  const { title, description, location, date, capacity } = req.body;
  if (!title || !description || !location || !date || !capacity) {
    return res.status(400).json({ message: "All event fields are required." });
  }

  try {
    const event = new Event({
      title,
      description,
      location,
      date,
      capacity,
    });
    await event.save();
    res.status(201).json(event);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Failed to create event." });
  }
});

router.get("/:id", async (req, res) => {
  try {
    const event = await Event.findById(req.params.id);
    if (!event) {
      return res.status(404).json({ message: "Event not found." });
    }
    res.json(event);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Failed to fetch the event." });
  }
});

router.post("/:id/register", requireAuth, async (req, res) => {
  try {
    const event = await Event.findById(req.params.id);
    if (!event) {
      return res.status(404).json({ message: "Event not found." });
    }

    const name = req.user.name;
    const email = req.user.email;

    if (event.participants.some((participant) => participant.email === email)) {
      return res.status(400).json({ message: "This email is already registered for the event." });
    }

    if (event.participants.length >= event.capacity) {
      return res.status(400).json({ message: "Event is full." });
    }

    event.participants.push({ name, email });
    await event.save();
    res.json(event);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Failed to register for the event." });
  }
});

router.delete("/:id", requireAuth, requireRole("admin"), async (req, res) => {
  try {
    const event = await Event.findByIdAndDelete(req.params.id);
    if (!event) {
      return res.status(404).json({ message: "Event not found." });
    }
    res.json({ message: "Event deleted." });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Failed to delete the event." });
  }
});

module.exports = router;
