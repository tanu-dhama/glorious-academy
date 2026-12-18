
const express = require("express");
const router = express.Router();

const {
    addFee,
    getAllFees,
    getStudentFees,
    recordFeePayment,
    updateFee,
    deleteFee
} = require("../controllers/feeController");

const {
    authenticateToken,
    authorizeRoles
} = require("../middleware/authMiddleware");

// All fee management routes require authentication
router.use(authenticateToken);

// Get all fee records
router.get(
    "/",
    authorizeRoles("admin"),
    getAllFees
);

// Get fees of a particular student
router.get(
    "/student/:studentId",
    authorizeRoles("admin"),
    getStudentFees
);

// Create a fee record
router.post(
    "/",
    authorizeRoles("admin"),
    addFee
);

// Record a payment
router.put(
    "/:id/payment",
    authorizeRoles("admin"),
    recordFeePayment
);

// Update fee details
router.put(
    "/:id",
    authorizeRoles("admin"),
    updateFee
);

// Delete a fee record
router.delete(
    "/:id",
    authorizeRoles("admin"),
    deleteFee
);

module.exports = router;
