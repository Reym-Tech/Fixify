const Booking = require("../models/Booking");

/**
 * Create a new booking
 * @route POST /api/bookings
 * @access Private (customer)
 */
exports.createBooking = async (req, res) => {
  try {
    const { serviceType, description, location, price } = req.body;

    if (!serviceType || !description) {
      return res.status(400).json({
        success: false,
        message: "Service type and description are required",
      });
    }

    const bookingData = {
      customer: req.user.id,
      serviceType,
      description,
      location,
      price: price ? Number(price) : undefined,
    };

    if (req.file) {
      bookingData.photo = {
        data: req.file.buffer,
        contentType: req.file.mimetype,
      };
    }

    const booking = new Booking(bookingData);
    await booking.save();

    // populate customer name for notification payload
    await booking.populate("customer", "firstName lastName");

    // emit realtime notification to handymen of matching job if socket is available
    try {
      const io = req.app && req.app.get && req.app.get("io");
      if (io) {
        const room = `job-${booking.serviceType}`;
        const payload = {
          id: booking._id,
          serviceType: booking.serviceType,
          description: booking.description,
          location: booking.location,
          customerName:
            booking.customer && booking.customer.firstName
              ? `${booking.customer.firstName} ${booking.customer.lastName}`
              : "",
          createdAt: booking.createdAt,
          photo_url: booking.photo
            ? `/api/bookings/${booking._id}/photo`
            : null,
        };
        io.to(room).emit("new-booking", payload);
      }
    } catch (emitErr) {
      console.error("Failed to emit booking notification:", emitErr);
    }

    res.status(201).json({
      success: true,
      message: "Booking created successfully",
      data: booking,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * Get pending bookings relevant to a handyman's job type
 * @route GET /api/bookings/handyman
 * @access Private (handyman)
 */
exports.getHandymanBookings = async (req, res) => {
  try {
    if (req.user.role !== "handyman") {
      return res.status(403).json({ success: false, message: "Forbidden" });
    }

    const handymenJob = req.user.job;
    if (!handymenJob) {
      return res.status(400).json({
        success: false,
        message: "Handyman does not have a job assigned",
      });
    }

    const bookings = await Booking.find({
      serviceType: handymenJob,
      status: "pending",
    })
      .populate("customer", "firstName lastName")
      .lean();

    // attach photo URL for front-end convenience
    const result = bookings.map((b) => {
      return {
        ...b,
        photo_url: b.photo ? `/api/bookings/${b._id}/photo` : null,
        customerName:
          b.customer && b.customer.firstName
            ? `${b.customer.firstName} ${b.customer.lastName}`
            : "",
      };
    });

    res.json({ success: true, data: result });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * Serve booking photo
 * @route GET /api/bookings/:id/photo
 * @access Private (customer/handyman/admin)
 */
exports.getBookingPhoto = async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.id).select("photo");
    if (!booking || !booking.photo || !booking.photo.data) {
      return res.status(404).json({ message: "Photo not found" });
    }
    res.contentType(booking.photo.contentType);
    res.send(booking.photo.data);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
