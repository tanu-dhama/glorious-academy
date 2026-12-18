
const express = require("express");
const router = express.Router();

const {
    createExam,
    getAllExams,
    updateExam,
    deleteExam
} = require("../controllers/examController");

const {
    authenticateToken,
    authorizeRoles
} = require("../middleware/authMiddleware");

// All exam routes require authentication
router.use(authenticateToken);

// Admin and Teacher - View Exams
router.get(
    "/",
    authorizeRoles("admin", "teacher"),
    getAllExams
);

// Admin Only - Create Exam
router.post(
    "/",
    authorizeRoles("admin"),
    createExam
);

// Admin Only - Update Exam
router.put(
    "/:id",
    authorizeRoles("admin"),
    updateExam
);

// Admin Only - Delete Exam
router.delete(
    "/:id",
    authorizeRoles("admin"),
    deleteExam
);

module.exports = router;
