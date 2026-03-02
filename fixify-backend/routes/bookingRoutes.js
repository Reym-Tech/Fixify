const express = require("express");
const router = express.Router();
const auth = require("../middleware/auth");
const authorizeRoles = require("../middleware/roles");
const multer = require("multer");
const upload = multer(); // memory storage

const {
  createBooking,
  getHandymanBookings,
  getBookingPhoto,
} = require("../controllers/bookingController");

// create booking (customer)
router.post("/", auth, upload.single("photo"), createBooking);

// handyman view pending bookings for their job
router.get("/handyman", auth, authorizeRoles("handyman"), getHandymanBookings);

// serve photo (public so frontend image widgets can load without needing auth header)
router.get("/:id/photo", getBookingPhoto);

module.exports = router;
