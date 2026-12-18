
const express = require("express");
const router = express.Router();

const {
    addResult,
    getAllResults,
    getStudentResults,
    getClassResults,
    updateResult,
    deleteResult
} = require("../controllers/examController");

const {
    authenticateToken,
    authorizeRoles
} = require("../middleware/authMiddleware");

// All result routes require authentication
router.use(authenticateToken);

// Admin and Teacher - Add Student Result
router.post(
    "/",
    authorizeRoles("admin", "teacher"),
    addResult
);

// Admin and Teacher - Get All Results
router.get(
    "/",
    authorizeRoles("admin", "teacher"),
    getAllResults
);

// Admin and Teacher - Get Student Results
router.get(
    "/student/:studentId",
    authorizeRoles("admin", "teacher"),
    getStudentResults
);

// Admin and Teacher - Get Exam-wise Class Results
router.get(
    "/exam/:examId",
    authorizeRoles("admin", "teacher"),
    getClassResults
);

// Admin and Teacher - Update Result
router.put(
    "/:id",
    authorizeRoles("admin", "teacher"),
    updateResult
);

// Admin Only - Delete Result
router.delete(
    "/:id",
    authorizeRoles("admin"),
    deleteResult
);

module.exports = router;
