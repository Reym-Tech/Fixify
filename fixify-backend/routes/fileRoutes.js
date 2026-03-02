const express = require("express");
const router = express.Router();
const auth = require("../middleware/auth");
const User = require("../models/User");

// serve credential image/buffer
router.get("/users/:id/credentials", auth, async (req, res) => {
  try {
    if (req.user.role !== "admin" && req.user.id !== req.params.id) {
      return res.status(403).json({ message: "Forbidden" });
    }
    const user = await User.findById(req.params.id).select("credentials");
    if (!user || !user.credentials || !user.credentials.data) {
      return res.status(404).json({ message: "Credentials not found" });
    }
    res.contentType(user.credentials.contentType);
    res.send(user.credentials.data);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.get("/users/:id/validID", auth, async (req, res) => {
  try {
    if (req.user.role !== "admin" && req.user.id !== req.params.id) {
      return res.status(403).json({ message: "Forbidden" });
    }
    const user = await User.findById(req.params.id).select("validID");
    if (!user || !user.validID || !user.validID.data) {
      return res.status(404).json({ message: "Valid ID not found" });
    }
    res.contentType(user.validID.contentType);
    res.send(user.validID.data);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Admin endpoint: list handymen and provide URLs for their uploaded documents
router.get("/admin/handymen-documents", auth, async (req, res) => {
  try {
    // only admins may access this
    if (req.user.role !== "admin") {
      return res.status(403).json({ message: "Forbidden" });
    }

    const handymen = await User.find({ role: "handyman" }).select(
      "firstName lastName email verificationStatus job rejectionReason",
    );

    const result = handymen.map((h) => ({
      id: h._id,
      name: `${h.firstName} ${h.lastName}`,
      email: h.email,
      verificationStatus: h.verificationStatus,
      job: h.job || null,
      rejectionReason: h.rejectionReason || null,
      credentials_url: `/api/files/users/${h._id}/credentials`,
      validID_url: `/api/files/users/${h._id}/validID`,
    }));

    res.json(result);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
