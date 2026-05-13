const mongoose = require("mongoose");

const participantSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true },
  registeredAt: { type: Date, default: Date.now },
});

const eventSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true },
  description: { type: String, required: true, trim: true },
  location: { type: String, required: true, trim: true },
  date: { type: Date, required: true },
  capacity: { type: Number, required: true, min: 1 },
  participants: { type: [participantSchema], default: [] },
  createdAt: { type: Date, default: Date.now },
});

eventSchema.virtual("remainingSeats").get(function () {
  return this.capacity - this.participants.length;
});

eventSchema.set("toJSON", { virtuals: true });

module.exports = mongoose.model("Event", eventSchema);
