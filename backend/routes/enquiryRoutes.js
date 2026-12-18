
const express = require("express");
const router = express.Router();

const {
    submitEnquiry,
    getAllEnquiries,
    getEnquiryById,
    updateEnquiryStatus,
    deleteEnquiry,
    getEnquiryStats
} = require("../controllers/enquiryController");

const {
    authenticateToken,
    authorizeRoles
} = require("../middleware/authMiddleware");

// Public - Submit enquiry
router.post("/", submitEnquiry);

// Admin - All enquiry management routes
router.use(authenticateToken);
router.use(authorizeRoles("admin"));

// Enquiry statistics (keep before /:id)
router.get("/stats", getEnquiryStats);

// Get all enquiries
router.get("/", getAllEnquiries);

// Get single enquiry
router.get("/:id", getEnquiryById);

// Update enquiry status
router.put("/:id/status", updateEnquiryStatus);

// Delete enquiry
router.delete("/:id", deleteEnquiry);

module.exports = router;
