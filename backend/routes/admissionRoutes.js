
const express = require("express");
const router = express.Router();

const {
    submitAdmission,
    getAllAdmissions,
    updateAdmissionStatus
} = require("../controllers/admissionController");

const {
    authenticateToken,
    authorizeRoles
} = require("../middleware/authMiddleware");

// Public Route - Parents can submit applications
router.post("/", submitAdmission);

// Admin Authentication for remaining routes
router.use(authenticateToken, authorizeRoles("admin"));

// Get All Admission Applications
router.get("/", getAllAdmissions);

// Approve / Reject / Update Status
router.put("/:id/status", updateAdmissionStatus);

module.exports = router;
