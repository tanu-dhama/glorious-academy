
const express = require("express");
const router = express.Router();

const {
    addParent,
    getAllParents,
    getMyChildren,
    getMyChildAttendance,
    getMyChildResults,
    getMyChildFees,
    updateMyProfile,
    getMyProfile
} = require("../controllers/parentController");

const {
    authenticateToken,
    authorizeRoles
} = require("../middleware/authMiddleware");

// Parent Dashboard
router.get(
    "/my-children",
    authenticateToken,
    authorizeRoles("parent"),
    getMyChildren
);

// Parent - Update Own Profile
router.put(
    "/my-profile",
    authenticateToken,
    authorizeRoles("parent"),
    updateMyProfile
);

// Parent - View Own Profile
router.get(
    "/my-profile",
    authenticateToken,
    authorizeRoles("parent"),
    getMyProfile
);

// Parent - View Child Attendance
router.get(
    "/my-children/:studentId/attendance",
    authenticateToken,
    authorizeRoles("parent"),
    getMyChildAttendance
);

// Parent - View Child Exam Results
router.get(
    "/my-children/:studentId/results",
    authenticateToken,
    authorizeRoles("parent"),
    getMyChildResults
);

// Parent - View Child Fee Details
router.get(
    "/my-children/:studentId/fees",
    authenticateToken,
    authorizeRoles("parent"),
    getMyChildFees
);

// Admin Authentication
router.use(authenticateToken, authorizeRoles("admin"));
// Parent Dashboard - Get Own Children
router.get(
    "/my-children",
    authenticateToken,
    authorizeRoles("parent"),
    getMyChildren
);

// Create Parent Account
router.post("/", addParent);

// Get All Parents
router.get("/", getAllParents);

module.exports = router;
