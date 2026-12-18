
const express = require("express");
const router = express.Router();

const {
    addTeacher,
    getAllTeachers,
    getTeacherById,
    updateTeacher,
    deleteTeacher
} = require("../controllers/teacherController");

const {
    authenticateToken,
    authorizeRoles
} = require("../middleware/authMiddleware");

// Admin Authentication
router.use(authenticateToken, authorizeRoles("admin"));

// Add New Teacher
router.post("/", addTeacher);

// Get All Teachers
router.get("/", getAllTeachers);

// Get Single Teacher
router.get("/:id", getTeacherById);

// Update Teacher
router.put("/:id", updateTeacher);

// Delete / Deactivate Teacher
router.delete("/:id", deleteTeacher);

module.exports = router;
