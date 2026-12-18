
const db = require("../config/database");

const allowedStatuses = [
    "new",
    "in_progress",
    "resolved",
    "rejected"
];

// Submit public enquiry
const submitEnquiry = (req, res) => {
    try {
        const {
            fullName,
            email,
            phone,
            subject,
            message
        } = req.body;

        if (!fullName || !email || !phone || !subject || !message) {
            return res.status(400).json({
                success: false,
                message: "All enquiry fields are required."
            });
        }

        const emailValue = email.trim().toLowerCase();

        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailValue)) {
            return res.status(400).json({
                success: false,
                message: "Please enter a valid email address."
            });
        }

        const result = db.prepare(`
            INSERT INTO enquiries (
                full_name,
                email,
                phone,
                subject,
                message
            )
            VALUES (?, ?, ?, ?, ?)
        `).run(
            fullName.trim(),
            emailValue,
            phone.trim(),
            subject.trim(),
            message.trim()
        );

        return res.status(201).json({
            success: true,
            message: "Enquiry submitted successfully. Our team will contact you soon.",
            enquiryId: Number(result.lastInsertRowid)
        });

    } catch (error) {
        console.error("Submit Enquiry Error:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to submit enquiry."
        });
    }
};


// Get all enquiries
const getAllEnquiries = (req, res) => {
    try {
        const { status, search } = req.query;

        let query = `
            SELECT *
            FROM enquiries
            WHERE 1 = 1
        `;

        const params = [];

        if (status) {
            if (!allowedStatuses.includes(status)) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid enquiry status."
                });
            }

            query += " AND status = ?";
            params.push(status);
        }

        if (search) {
            query += `
                AND (
                    full_name LIKE ?
                    OR email LIKE ?
                    OR phone LIKE ?
                    OR subject LIKE ?
                )
            `;

            const searchValue = `%${search}%`;
            params.push(
                searchValue,
                searchValue,
                searchValue,
                searchValue
            );
        }

        query += " ORDER BY created_at DESC";

        const enquiries = db.prepare(query).all(...params);

        return res.json({
            success: true,
            totalEnquiries: enquiries.length,
            enquiries
        });

    } catch (error) {
        console.error("Get Enquiries Error:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to fetch enquiries."
        });
    }
};


// Get enquiry by ID
const getEnquiryById = (req, res) => {
    try {
        const enquiryId = Number(req.params.id);

        if (!Number.isInteger(enquiryId) || enquiryId <= 0) {
            return res.status(400).json({
                success: false,
                message: "Invalid enquiry ID."
            });
        }

        const enquiry = db.prepare(`
            SELECT * FROM enquiries WHERE id = ?
        `).get(enquiryId);

        if (!enquiry) {
            return res.status(404).json({
                success: false,
                message: "Enquiry not found."
            });
        }

        return res.json({
            success: true,
            enquiry
        });

    } catch (error) {
        console.error("Get Enquiry Error:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to fetch enquiry."
        });
    }
};


// Update enquiry status
const updateEnquiryStatus = (req, res) => {
    try {
        const enquiryId = Number(req.params.id);
        const { status } = req.body;

        if (!Number.isInteger(enquiryId) || enquiryId <= 0 ||
            !allowedStatuses.includes(status)) {
            return res.status(400).json({
                success: false,
                message: "Invalid enquiry ID or status."
            });
        }

        const result = db.prepare(`
            UPDATE enquiries
            SET status = ?
            WHERE id = ?
        `).run(status, enquiryId);

        if (result.changes === 0) {
            return res.status(404).json({
                success: false,
                message: "Enquiry not found."
            });
        }

        return res.json({
            success: true,
            message: "Enquiry status updated successfully."
        });

    } catch (error) {
        console.error("Update Enquiry Error:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to update enquiry."
        });
    }
};


// Delete enquiry
const deleteEnquiry = (req, res) => {
    try {
        const enquiryId = Number(req.params.id);

        const result = db.prepare(`
            DELETE FROM enquiries WHERE id = ?
        `).run(enquiryId);

        if (result.changes === 0) {
            return res.status(404).json({
                success: false,
                message: "Enquiry not found."
            });
        }

        return res.json({
            success: true,
            message: "Enquiry deleted successfully."
        });

    } catch (error) {
        console.error("Delete Enquiry Error:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to delete enquiry."
        });
    }
};


// Enquiry statistics
const getEnquiryStats = (req, res) => {
    try {
        const stats = db.prepare(`
            SELECT
                COUNT(*) AS totalEnquiries,
                SUM(CASE WHEN status = 'new' THEN 1 ELSE 0 END) AS newEnquiries,
                SUM(CASE WHEN status = 'in_progress' THEN 1 ELSE 0 END) AS inProgress,
                SUM(CASE WHEN status = 'resolved' THEN 1 ELSE 0 END) AS resolved,
                SUM(CASE WHEN status = 'rejected' THEN 1 ELSE 0 END) AS rejected
            FROM enquiries
        `).get();

        return res.json({
            success: true,
            stats
        });

    } catch (error) {
        console.error("Enquiry Stats Error:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to fetch enquiry statistics."
        });
    }
};


module.exports = {
    submitEnquiry,
    getAllEnquiries,
    getEnquiryById,
    updateEnquiryStatus,
    deleteEnquiry,
    getEnquiryStats
};
