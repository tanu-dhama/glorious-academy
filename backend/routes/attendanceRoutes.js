const express = require("express");
const router = express.Router();

const {
    markAttendance,
    getAllAttendance,
    updateAttendance,
    deleteAttendance,
    getStudentAttendanceSummary,
    getClassAttendanceReport,
    getClassAttendanceByDate,
    markBulkAttendance
} = require("../controllers/attendanceController");

const {
    authenticateToken,
    authorizeRoles
} = require("../middleware/authMiddleware");

// Admin and Teacher - Mark Attendance
router.post(
    "/",
    authenticateToken,
    authorizeRoles("admin", "teacher"),
    markAttendance
);



// Admin and Teacher - Bulk Mark Attendance
router.post(
    "/bulk",
    authenticateToken,
    authorizeRoles("admin", "teacher"),
    markBulkAttendance
);

// Admin and Teacher - Get Attendance Records
router.get(
    "/",
    authenticateToken,
    authorizeRoles("admin", "teacher"),
    getAllAttendance
);

// Admin and Teacher - Student Attendance Summary
router.get(
    "/student/:studentId/summary",
    authenticateToken,
    authorizeRoles("admin", "teacher"),
    getStudentAttendanceSummary
);

// Admin and Teacher - Class-wise Attendance Report
router.get(
    "/class/:classId/report",
    authenticateToken,
    authorizeRoles("admin", "teacher"),
    getClassAttendanceReport
);

// Admin and Teacher - Date-wise Class Attendance Report
router.get(
    "/class/:classId/date-report",
    authenticateToken,
    authorizeRoles("admin", "teacher"),
    getClassAttendanceByDate
);
// Admin and Teacher - Update Attendance
router.put(
    "/:id",
    authenticateToken,
    authorizeRoles("admin", "teacher"),
    updateAttendance
);

// Admin Only - Delete Attendance
router.delete(
    "/:id",
    authenticateToken,
    authorizeRoles("admin"),
    deleteAttendance
);

module.exports = router;