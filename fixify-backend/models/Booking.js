const mongoose = require("mongoose");

const bookingSchema = new mongoose.Schema(
  {
    customer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
    technician: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
    serviceType: String,
    description: String,
    // optional image uploaded by customer to show issue
    photo: {
      data: Buffer,
      contentType: String,
    },
    // customer location (address) - stored as text for now
    location: String,
    price: Number,
    status: {
      type: String,
      enum: ["pending", "accepted", "in_progress", "completed", "cancelled"],
      default: "pending",
    },
  },
  { timestamps: true },
);

module.exports = mongoose.model("Booking", bookingSchema);
