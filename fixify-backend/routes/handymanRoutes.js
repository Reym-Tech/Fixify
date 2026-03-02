const express = require("express");
const router = express.Router();
const auth = require("../middleware/auth");
const authorizeRoles = require("../middleware/roles");
const {
  getPendingHandymen,
  getApprovedHandymen,
  getHandymenByJob,
  approveHandyman,
  rejectHandyman,
  getAvailableServices,
  updateHandyman,
} = require("../controllers/handymanController");

/**
 * PUBLIC ROUTES
 */

// Get available services (for customer service selection)
// GET /api/handymen/available-services
router.get("/available-services", getAvailableServices);

// Get approved handymen (read-only, no sensitive data)
// GET /api/handymen/approved
router.get("/approved", getApprovedHandymen);

// Get handymen by specific job type
// GET /api/handymen/by-job/:job
router.get("/by-job/:job", getHandymenByJob);

/**
 * PROTECTED ROUTES - ADMIN ONLY
 */

// Get all pending handyman applications
// GET /api/handymen/pending
router.get("/pending", auth, authorizeRoles("admin"), getPendingHandymen);

// Approve handyman and assign job
// PATCH /api/handymen/:id/approve
router.patch("/:id/approve", auth, authorizeRoles("admin"), approveHandyman);

// Reject handyman
// PATCH /api/handymen/:id/reject
router.patch("/:id/reject", auth, authorizeRoles("admin"), rejectHandyman);

/**
 * PROTECTED ROUTES - HANDYMAN OR ADMIN
 */

// Update handyman profile
// PATCH /api/handymen/:id
router.patch("/:id", auth, authorizeRoles("handyman", "admin"), updateHandyman);

module.exports = router;
