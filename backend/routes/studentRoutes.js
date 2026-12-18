
const express = require("express");
const router = express.Router();

const {
    addStudent,
    getAllStudents,
    getStudentById,
    updateStudent,
        deleteStudent,
    linkParentToStudent
} = require("../controllers/studentController");

const {
    authenticateToken,
    authorizeRoles
} = require("../middleware/authMiddleware");

// All routes require Admin login
router.use(authenticateToken, authorizeRoles("admin"));

// Add New Student
router.post("/", addStudent);
// Link Parent Account to Student
router.put("/:id/link-parent", linkParentToStudent);

// Get All Students
router.get("/", getAllStudents);

// Get Single Student
router.get("/:id", getStudentById);

// Update Student
router.put("/:id", updateStudent);

// Delete Student
router.delete("/:id", deleteStudent);

module.exports = router;
