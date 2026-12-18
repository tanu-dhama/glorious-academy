
const express = require("express");
const router = express.Router();

const { getDashboardStats } = require("../controllers/dashboardController");

const {
    authenticateToken,
    authorizeRoles
} = require("../middleware/authMiddleware");

// Admin Dashboard Statistics
router.get(
    "/stats",
    authenticateToken,
    authorizeRoles("admin"),
    getDashboardStats
);

module.exports = router;
