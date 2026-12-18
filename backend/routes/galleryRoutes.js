
const express = require("express");
const router = express.Router();

const {
    getAllGalleryImages,
    getGalleryImageById,
    uploadGalleryImage,
    updateGalleryImage,
    deleteGalleryImage
} = require("../controllers/galleryController");

const uploadGallery = require("../middleware/uploadMiddleware");

const {
    authenticateToken,
    authorizeRoles
} = require("../middleware/authMiddleware");

// Public gallery routes
router.get("/", getAllGalleryImages);
router.get("/:id", getGalleryImageById);

// Admin-only gallery management
router.post(
    "/",
    authenticateToken,
    authorizeRoles("admin"),
    uploadGallery.single("image"),
    uploadGalleryImage
);

router.put(
    "/:id",
    authenticateToken,
    authorizeRoles("admin"),
    uploadGallery.single("image"),
    updateGalleryImage
);

router.delete(
    "/:id",
    authenticateToken,
    authorizeRoles("admin"),
    deleteGalleryImage
);

// Handle upload errors
router.use((error, req, res, next) => {
    if (error instanceof require("multer").MulterError) {
        return res.status(400).json({
            success: false,
            message: error.code === "LIMIT_FILE_SIZE"
                ? "Image size must not exceed 5 MB."
                : error.message
        });
    }

    if (error) {
        return res.status(400).json({
            success: false,
            message: error.message
        });
    }

    next();
});

module.exports = router;
