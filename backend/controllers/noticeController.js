
const db = require("../config/database");

const allowedCategories = [
    "general",
    "academic",
    "examination",
    "holiday",
    "event"
];

// Create notice
const createNotice = (req, res) => {
    try {
        const { title, description, category, publishDate } = req.body;

        if (!title || !description || !category) {
            return res.status(400).json({
                success: false,
                message: "Title, description and category are required."
            });
        }

        const normalizedCategory = category.toLowerCase();

        if (!allowedCategories.includes(normalizedCategory)) {
            return res.status(400).json({
                success: false,
                message: "Invalid notice category."
            });
        }

        const result = db.prepare(`
            INSERT INTO notices (
                title,
                description,
                category,
                publish_date,
                created_by
            )
            VALUES (?, ?, ?, ?, ?)
        `).run(
            title.trim(),
            description.trim(),
            normalizedCategory,
            publishDate || new Date().toISOString().slice(0, 10),
            req.user.id
        );

        return res.status(201).json({
            success: true,
            message: "Notice published successfully.",
            noticeId: Number(result.lastInsertRowid)
        });

    } catch (error) {
        console.error("Create Notice Error:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to create notice."
        });
    }
};


// Get all notices
const getAllNotices = (req, res) => {
    try {
        const { category } = req.query;

        let query = `
            SELECT n.*, u.full_name AS created_by_name
            FROM notices n
            LEFT JOIN users u ON n.created_by = u.id
            WHERE 1 = 1
        `;

        const params = [];

        if (category) {
            query += " AND n.category = ?";
            params.push(category.toLowerCase());
        }

        query += " ORDER BY n.publish_date DESC, n.id DESC";

        const notices = db.prepare(query).all(...params);

        return res.json({
            success: true,
            totalNotices: notices.length,
            notices
        });

    } catch (error) {
        console.error("Get Notices Error:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to fetch notices."
        });
    }
};


// Get latest published notices
const getLatestNotices = (req, res) => {
    try {
        const limit = Math.min(
            Math.max(parseInt(req.query.limit) || 5, 1),
            20
        );

        const notices = db.prepare(`
            SELECT id, title, description, category, publish_date
            FROM notices
            WHERE publish_date <= date('now')
            ORDER BY publish_date DESC, id DESC
            LIMIT ?
        `).all(limit);

        return res.json({
            success: true,
            totalNotices: notices.length,
            notices
        });

    } catch (error) {
        console.error("Latest Notices Error:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to fetch latest notices."
        });
    }
};


// Get notice by ID
const getNoticeById = (req, res) => {
    try {
        const noticeId = Number(req.params.id);

        const notice = db.prepare(`
            SELECT n.*, u.full_name AS created_by_name
            FROM notices n
            LEFT JOIN users u ON n.created_by = u.id
            WHERE n.id = ?
        `).get(noticeId);

        if (!notice) {
            return res.status(404).json({
                success: false,
                message: "Notice not found."
            });
        }

        return res.json({
            success: true,
            notice
        });

    } catch (error) {
        console.error("Get Notice Error:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to fetch notice."
        });
    }
};


// Update notice
const updateNotice = (req, res) => {
    try {
        const noticeId = Number(req.params.id);
        const { title, description, category, publishDate } = req.body;

        const existingNotice = db.prepare(`
            SELECT * FROM notices WHERE id = ?
        `).get(noticeId);

        if (!existingNotice) {
            return res.status(404).json({
                success: false,
                message: "Notice not found."
            });
        }

        const newTitle = title ?? existingNotice.title;
        const newDescription = description ?? existingNotice.description;
        const newCategory = category
            ? category.toLowerCase()
            : existingNotice.category;
        const newPublishDate = publishDate ?? existingNotice.publish_date;

        if (!String(newTitle).trim() || !String(newDescription).trim() ||
            !allowedCategories.includes(newCategory)) {
            return res.status(400).json({
                success: false,
                message: "Invalid notice details."
            });
        }

        db.prepare(`
            UPDATE notices
            SET title = ?,
                description = ?,
                category = ?,
                publish_date = ?
            WHERE id = ?
        `).run(
            String(newTitle).trim(),
            String(newDescription).trim(),
            newCategory,
            newPublishDate,
            noticeId
        );

        return res.json({
            success: true,
            message: "Notice updated successfully."
        });

    } catch (error) {
        console.error("Update Notice Error:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to update notice."
        });
    }
};


// Delete notice
const deleteNotice = (req, res) => {
    try {
        const noticeId = Number(req.params.id);

        const result = db.prepare(`
            DELETE FROM notices WHERE id = ?
        `).run(noticeId);

        if (result.changes === 0) {
            return res.status(404).json({
                success: false,
                message: "Notice not found."
            });
        }

        return res.json({
            success: true,
            message: "Notice deleted successfully."
        });

    } catch (error) {
        console.error("Delete Notice Error:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to delete notice."
        });
    }
};


module.exports = {
    createNotice,
    getAllNotices,
    getLatestNotices,
    getNoticeById,
    updateNotice,
    deleteNotice
};
