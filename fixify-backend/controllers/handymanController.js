const User = require("../models/User");

/**
 * Get all pending handyman applications for admin review
 * @route GET /api/handymen/pending
 * @access Private (admin only)
 */
exports.getPendingHandymen = async (req, res) => {
  try {
    const handymen = await User.find({
      role: "handyman",
      verificationStatus: "pending",
    }).select("-password -credentials.data -validID.data");

    res.json({
      success: true,
      message: "Pending handymen fetched successfully",
      data: handymen,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

/**
 * Get all approved handymen
 * @route GET /api/handymen/approved
 * @access Public
 */
exports.getApprovedHandymen = async (req, res) => {
  try {
    const handymen = await User.find({
      role: "handyman",
      verificationStatus: "approved",
    }).select("-password -credentials.data -validID.data");

    res.json({
      success: true,
      message: "Approved handymen fetched successfully",
      data: handymen,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

/**
 * Get handymen by job type (for customer service selection)
 * @route GET /api/handymen/by-job/:job
 * @access Public
 */
exports.getHandymenByJob = async (req, res) => {
  try {
    const { job } = req.params;

    const handymen = await User.find({
      role: "handyman",
      verificationStatus: "approved",
      job: job,
    }).select("-password -credentials.data -validID.data");

    res.json({
      success: true,
      message: `Handymen with job '${job}' fetched successfully`,
      data: handymen,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

/**
 * Approve handyman and assign job type
 * @route PATCH /api/handymen/:id/approve
 * @access Private (admin only)
 * @body { job: string }
 */
exports.approveHandyman = async (req, res) => {
  try {
    const { id } = req.params;
    const { job } = req.body;

    // Validate job type
    const validJobs = ["Electrician", "Plumber", "Carpenter", "Technician"];
    if (!job || !validJobs.includes(job)) {
      return res.status(400).json({
        success: false,
        message: `Invalid job type. Must be one of: ${validJobs.join(", ")}`,
      });
    }

    const handyman = await User.findByIdAndUpdate(
      id,
      {
        verificationStatus: "approved",
        job: job,
        verifiedBadge: true,
      },
      { new: true },
    ).select("-password -credentials.data -validID.data");

    if (!handyman) {
      return res.status(404).json({
        success: false,
        message: "Handyman not found",
      });
    }

    res.json({
      success: true,
      message: "Handyman approved successfully",
      data: handyman,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

/**
 * Reject handyman application
 * @route PATCH /api/handymen/:id/reject
 * @access Private (admin only)
 * @body { reason: string }
 */
exports.rejectHandyman = async (req, res) => {
  try {
    const { id } = req.params;
    const { reason } = req.body;

    if (!reason || reason.trim().length === 0) {
      return res.status(400).json({
        success: false,
        message: "Rejection reason is required",
      });
    }

    const handyman = await User.findByIdAndUpdate(
      id,
      {
        verificationStatus: "rejected",
        rejectionReason: reason,
      },
      { new: true },
    ).select("-password -credentials.data -validID.data");

    if (!handyman) {
      return res.status(404).json({
        success: false,
        message: "Handyman not found",
      });
    }

    res.json({
      success: true,
      message: "Handyman rejected successfully",
      data: handyman,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

/**
 * Get available service types with handyman count
 * @route GET /api/handymen/available-services
 * @access Public
 */
exports.getAvailableServices = async (req, res) => {
  try {
    const validJobs = ["Electrician", "Plumber", "Carpenter", "Technician"];

    const services = await Promise.all(
      validJobs.map(async (job) => {
        const count = await User.countDocuments({
          role: "handyman",
          verificationStatus: "approved",
          job: job,
        });

        return {
          name: job,
          available: count > 0,
          count: count,
          handymen:
            count > 0
              ? await User.find({
                  role: "handyman",
                  verificationStatus: "approved",
                  job: job,
                }).select("-password -credentials.data -validID.data")
              : [],
        };
      }),
    );

    res.json({
      success: true,
      message: "Available services fetched successfully",
      data: services,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

/**
 * Update handyman info (handyman can update their own)
 * @route PATCH /api/handymen/:id
 * @access Private (handyman or admin)
 */
exports.updateHandyman = async (req, res) => {
  try {
    const { id } = req.params;
    const { firstName, middleName, lastName, phone } = req.body;

    // Only allow handyman to update their own info, or admin to update anyone
    if (req.user.id !== id && req.user.role !== "admin") {
      return res.status(403).json({
        success: false,
        message: "You can only update your own information",
      });
    }

    const updateData = {};
    if (firstName) updateData.firstName = firstName;
    if (middleName) updateData.middleName = middleName;
    if (lastName) updateData.lastName = lastName;
    if (phone) updateData.phone = phone;

    const handyman = await User.findByIdAndUpdate(id, updateData, {
      new: true,
    }).select("-password -credentials.data -validID.data");

    if (!handyman) {
      return res.status(404).json({
        success: false,
        message: "Handyman not found",
      });
    }

    res.json({
      success: true,
      message: "Handyman updated successfully",
      data: handyman,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};
