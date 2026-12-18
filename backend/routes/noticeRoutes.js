
const express = require("express");
const router = express.Router();

const {
    createNotice,
    getAllNotices,
    getLatestNotices,
    getNoticeById,
    updateNotice,
    deleteNotice
} = require("../controllers/noticeController");

const {
    authenticateToken,
    authorizeRoles
} = require("../middleware/authMiddleware");

// Public - Latest published notices
router.get("/latest", getLatestNotices);

// Public - View all notices
router.get("/", getAllNotices);

// Public - View notice details
router.get("/:id", getNoticeById);

// Admin-only routes
router.post(
    "/",
    authenticateToken,
    authorizeRoles("admin"),
    createNotice
);

router.put(
    "/:id",
    authenticateToken,
    authorizeRoles("admin"),
    updateNotice
);

router.delete(
    "/:id",
    authenticateToken,
    authorizeRoles("admin"),
    deleteNotice
);

module.exports = router;
