
const express = require("express");
const router = express.Router();

const {
    addClass,
    getAllClasses,
    updateClass,
    assignClassTeacher,
    deleteClass
} = require("../controllers/classController");

const {
    authenticateToken,
    authorizeRoles
} = require("../middleware/authMiddleware");

// Admin Authentication
router.use(authenticateToken, authorizeRoles("admin"));

// Add New Class
router.post("/", addClass);

// Get All Classes
router.get("/", getAllClasses);

// Update Class
router.put("/:id", updateClass);

// Assign or Change Class Teacher
router.patch("/:id/teacher", assignClassTeacher);

// Delete Class
router.delete("/:id", deleteClass);

module.exports = router;
