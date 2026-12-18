
const db = require("../config/database");

// Submit Online Admission Application
const submitAdmission = (req, res) => {
    try {
        const {
            studentName,
            dob,
            gender,
            applyingClass,
            parentName,
            phone,
            email,
            address
        } = req.body;

        if (
            !studentName ||
            !dob ||
            !gender ||
            !applyingClass ||
            !parentName ||
            !phone ||
            !email ||
            !address
        ) {
            return res.status(400).json({
                success: false,
                message: "Please fill in all required admission details."
            });
        }

        const result = db.prepare(`
            INSERT INTO admissions (
                student_name,
                date_of_birth,
                gender,
                applying_class,
                parent_name,
                phone,
                email,
                address,
                status
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'pending')
        `).run(
            studentName.trim(),
            dob,
            gender,
            applyingClass,
            parentName.trim(),
            phone.trim(),
            email.trim().toLowerCase(),
            address.trim()
        );

        res.status(201).json({
            success: true,
            message: "Admission application submitted successfully.",
            admissionId: result.lastInsertRowid
        });

    } catch (error) {
       console.error("Admission submission error:", error.message);
console.error("Full error details:", error);

        res.status(500).json({
            success: false,
            message: "Unable to submit admission application."
        });
    }
};

// Get All Admission Applications
const getAllAdmissions = (req, res) => {
    try {
        const admissions = db.prepare(`
            SELECT *
            FROM admissions
            ORDER BY created_at DESC
        `).all();

        res.json({
            success: true,
            total: admissions.length,
            admissions
        });

    } catch (error) {
        console.error("Get admissions error:", error);

        res.status(500).json({
            success: false,
            message: "Unable to fetch admission applications."
        });
    }
};

// Update Admission Status
const updateAdmissionStatus = (req, res) => {
    try {
        const { id } = req.params;
        const { status } = req.body;

        const allowedStatuses = [
            "pending",
            "approved",
            "rejected"
        ];

        if (!allowedStatuses.includes(status)) {
            return res.status(400).json({
                success: false,
                message: "Invalid admission status."
            });
        }

        const admission = db.prepare(`
            SELECT id FROM admissions WHERE id = ?
        `).get(id);

        if (!admission) {
            return res.status(404).json({
                success: false,
                message: "Admission application not found."
            });
        }

        db.prepare(`
            UPDATE admissions
            SET status = ?
            WHERE id = ?
        `).run(status, id);

        res.json({
            success: true,
            message: "Admission status updated successfully."
        });

    } catch (error) {
        console.error("Update admission error:", error);

        res.status(500).json({
            success: false,
            message: "Unable to update admission status."
        });
    }
};

module.exports = {
    submitAdmission,
    getAllAdmissions,
    updateAdmissionStatus
};
