
const db = require("../config/database");
const fs = require("fs");
const path = require("path");

// Get all gallery images (Public)
const getAllGalleryImages = (req, res) => {
    try {
        const { category } = req.query;

        let query = `
            SELECT
                g.*,
                u.full_name AS uploaded_by_name
            FROM gallery g
            LEFT JOIN users u ON g.uploaded_by = u.id
            WHERE 1 = 1
        `;

        const params = [];

        if (category) {
            query += " AND g.category = ?";
            params.push(category);
        }

        query += " ORDER BY g.created_at DESC";

        const images = db.prepare(query).all(...params);

        return res.json({
            success: true,
            totalImages: images.length,
            images
        });

    } catch (error) {
        console.error("Get Gallery Error:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to fetch gallery images."
        });
    }
};


// Get single gallery image
const getGalleryImageById = (req, res) => {
    try {
        const imageId = Number(req.params.id);

        const image = db.prepare(`
            SELECT * FROM gallery WHERE id = ?
        `).get(imageId);

        if (!image) {
            return res.status(404).json({
                success: false,
                message: "Gallery image not found."
            });
        }

        return res.json({
            success: true,
            image
        });

    } catch (error) {
        console.error("Gallery Image Error:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to fetch gallery image."
        });
    }
};


// Upload gallery image
const uploadGalleryImage = (req, res) => {
    try {
        const { title, category } = req.body;

        if (!title || !category || !req.file) {
            if (req.file) {
                fs.unlinkSync(req.file.path);
            }

            return res.status(400).json({
                success: false,
                message: "Title, category and image are required."
            });
        }

        const imagePath = `/uploads/gallery/${req.file.filename}`;

        const result = db.prepare(`
            INSERT INTO gallery (
                title,
                image_path,
                category,
                uploaded_by
            )
            VALUES (?, ?, ?, ?)
        `).run(
            title.trim(),
            imagePath,
            category.trim(),
            req.user.id
        );

        return res.status(201).json({
            success: true,
            message: "Gallery image uploaded successfully.",
            imageId: Number(result.lastInsertRowid),
            imagePath
        });

    } catch (error) {
        if (req.file && fs.existsSync(req.file.path)) {
            fs.unlinkSync(req.file.path);
        }

        console.error("Upload Gallery Error:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to upload gallery image."
        });
    }
};


// Update gallery image details
const updateGalleryImage = (req, res) => {
    try {
        const imageId = Number(req.params.id);
        const { title, category } = req.body;

        const image = db.prepare(`
            SELECT * FROM gallery WHERE id = ?
        `).get(imageId);

        if (!image) {
            if (req.file) fs.unlinkSync(req.file.path);

            return res.status(404).json({
                success: false,
                message: "Gallery image not found."
            });
        }

        const newTitle = title || image.title;
        const newCategory = category || image.category;
        const newImagePath = req.file
            ? `/uploads/gallery/${req.file.filename}`
            : image.image_path;

        db.prepare(`
            UPDATE gallery
            SET title = ?,
                category = ?,
                image_path = ?
            WHERE id = ?
        `).run(
            newTitle.trim(),
            newCategory.trim(),
            newImagePath,
            imageId
        );

        if (req.file && image.image_path) {
            const oldPath = path.join(
                __dirname,
                "..",
                image.image_path.replace(/^\/+/, "")
            );

            if (fs.existsSync(oldPath)) {
                fs.unlinkSync(oldPath);
            }
        }

        return res.json({
            success: true,
            message: "Gallery image updated successfully."
        });

    } catch (error) {
        if (req.file && fs.existsSync(req.file.path)) {
            fs.unlinkSync(req.file.path);
        }

        console.error("Update Gallery Error:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to update gallery image."
        });
    }
};


// Delete gallery image
const deleteGalleryImage = (req, res) => {
    try {
        const imageId = Number(req.params.id);

        const image = db.prepare(`
            SELECT * FROM gallery WHERE id = ?
        `).get(imageId);

        if (!image) {
            return res.status(404).json({
                success: false,
                message: "Gallery image not found."
            });
        }

        db.prepare(`
            DELETE FROM gallery WHERE id = ?
        `).run(imageId);

        if (image.image_path) {
            const imagePath = path.join(
                __dirname,
                "..",
                image.image_path.replace(/^\/+/, "")
            );

            if (fs.existsSync(imagePath)) {
                fs.unlinkSync(imagePath);
            }
        }

        return res.json({
            success: true,
            message: "Gallery image deleted successfully."
        });

    } catch (error) {
        console.error("Delete Gallery Error:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to delete gallery image."
        });
    }
};


module.exports = {
    getAllGalleryImages,
    getGalleryImageById,
    uploadGalleryImage,
    updateGalleryImage,
    deleteGalleryImage
};
