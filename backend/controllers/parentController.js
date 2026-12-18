
const db = require("../config/database");
const bcrypt = require("bcryptjs");

// CREATE PARENT ACCOUNT
const addParent = (req, res) => {
    try {
        const {
            fullName,
            email,
            password,
            phone
        } = req.body;

        if (!fullName || !email || !password) {
            return res.status(400).json({
                success: false,
                message: "Full name, email and password are required."
            });
        }

        if (password.length < 8) {
            return res.status(400).json({
                success: false,
                message: "Password must be at least 8 characters long."
            });
        }

        const existingUser = db.prepare(`
            SELECT id FROM users WHERE email = ?
        `).get(email);

        if (existingUser) {
            return res.status(409).json({
                success: false,
                message: "Email is already registered."
            });
        }

        const hashedPassword = bcrypt.hashSync(password, 12);

        const result = db.prepare(`
            INSERT INTO users (
                full_name,
                email,
                password,
                role,
                phone
            )
            VALUES (?, ?, ?, 'parent', ?)
        `).run(
            fullName.trim(),
            email.trim().toLowerCase(),
            hashedPassword,
            phone || null
        );

        res.status(201).json({
            success: true,
            message: "Parent account created successfully.",
            parentId: result.lastInsertRowid
        });

    } catch (error) {
        console.error("Add parent error:", error);

        res.status(500).json({
            success: false,
            message: "Unable to create parent account."
        });
    }
};

// GET ALL PARENTS
const getAllParents = (req, res) => {
    try {
        const parents = db.prepare(`
            SELECT
                id,
                full_name,
                email,
                phone,
                is_active,
                created_at
            FROM users
            WHERE role = 'parent'
            ORDER BY created_at DESC
        `).all();

        res.json({
            success: true,
            totalParents: parents.length,
            parents
        });

    } catch (error) {
        console.error("Get parents error:", error);

        res.status(500).json({
            success: false,
            message: "Unable to fetch parents."
        });
    }
};


// GET LOGGED-IN PARENT'S CHILDREN
const getMyChildren = (req, res) => {
    try {
        const children = db.prepare(`
            SELECT
                s.id AS student_id,
                s.admission_number,
                s.date_of_birth,
                s.gender,
                s.address,
                s.admission_date,
                s.status,
                u.full_name AS student_name,
                c.class_name,
                c.section
            FROM students s
            JOIN users u ON s.user_id = u.id
            LEFT JOIN classes c ON s.class_id = c.id
            WHERE s.parent_user_id = ?
            ORDER BY u.full_name ASC
        `).all(req.user.id);

        res.json({
            success: true,
            totalChildren: children.length,
            children
        });

    } catch (error) {
        console.error("Get parent children error:", error);

        res.status(500).json({
            success: false,
            message: "Unable to fetch children details."
        });
    }
};

// UPDATE PARENT PROFILE
const updateMyProfile = (req, res) => {
    try {
        const { fullName, email, phone } = req.body;

        if (!fullName || !email) {
            return res.status(400).json({
                success: false,
                message: "Name and email are required."
            });
        }

        const cleanName = fullName.trim();
        const cleanEmail = email.trim().toLowerCase();

        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
            return res.status(400).json({
                success: false,
                message: "Please enter a valid email address."
            });
        }

        const existingUser = db.prepare(`
            SELECT id
            FROM users
            WHERE email = ?
            AND id != ?
        `).get(cleanEmail, req.user.id);

        if (existingUser) {
            return res.status(409).json({
                success: false,
                message: "This email is already registered."
            });
        }

        db.prepare(`
            UPDATE users
            SET full_name = ?,
                email = ?,
                phone = ?
            WHERE id = ?
            AND role = 'parent'
        `).run(
            cleanName,
            cleanEmail,
            phone ? phone.trim() : null,
            req.user.id
        );

        const updatedProfile = db.prepare(`
            SELECT id, full_name, email, phone, role
            FROM users
            WHERE id = ?
        `).get(req.user.id);

        res.json({
            success: true,
            message: "Profile updated successfully.",
            profile: updatedProfile
        });

    } catch (error) {
        console.error("Parent profile update error:", error);

        res.status(500).json({
            success: false,
            message: "Unable to update parent profile."
        });
    }
};


// GET CHILD'S ATTENDANCE
const getMyChildAttendance = (req, res) => {
    try {
        const studentId = Number(req.params.studentId);

        if (!Number.isInteger(studentId) || studentId <= 0) {
            return res.status(400).json({
                success: false,
                message: "Invalid student ID."
            });
        }

        // Verify that this student belongs to logged-in parent
        const student = db.prepare(`
            SELECT id
            FROM students
            WHERE id = ?
            AND parent_user_id = ?
        `).get(studentId, req.user.id);

        if (!student) {
            return res.status(404).json({
                success: false,
                message: "Linked student not found."
            });
        }

        const attendance = db.prepare(`
            SELECT
                attendance_date,
                status
            FROM attendance
            WHERE student_id = ?
            ORDER BY attendance_date DESC
        `).all(studentId);

        const summary = db.prepare(`
            SELECT
                COUNT(*) AS totalDays,
                COALESCE(SUM(CASE WHEN status = 'present' THEN 1 ELSE 0 END), 0) AS presentDays,
                COALESCE(SUM(CASE WHEN status = 'absent' THEN 1 ELSE 0 END), 0) AS absentDays,
                COALESCE(SUM(CASE WHEN status = 'late' THEN 1 ELSE 0 END), 0) AS lateDays,
                COALESCE(SUM(CASE WHEN status = 'leave' THEN 1 ELSE 0 END), 0) AS leaveDays
            FROM attendance
            WHERE student_id = ?
        `).get(studentId);

        res.json({
            success: true,
            summary,
            totalRecords: attendance.length,
            attendance
        });

    } catch (error) {
        console.error("Parent attendance error:", error);

        res.status(500).json({
            success: false,
            message: "Unable to fetch attendance records."
        });
    }
};


// GET CHILD'S EXAM RESULTS
const getMyChildResults = (req, res) => {
    try {
        const studentId = Number(req.params.studentId);

        if (!Number.isInteger(studentId) || studentId <= 0) {
            return res.status(400).json({
                success: false,
                message: "Invalid student ID."
            });
        }

        // Verify parent-child relationship
        const student = db.prepare(`
            SELECT id
            FROM students
            WHERE id = ?
            AND parent_user_id = ?
        `).get(studentId, req.user.id);

        if (!student) {
            return res.status(404).json({
                success: false,
                message: "Linked student not found."
            });
        }

        const results = db.prepare(`
            SELECT
                e.exam_name,
                e.exam_date,
                e.academic_session,
                r.subject,
                r.total_marks,
                r.obtained_marks,
                r.grade
            FROM results r
            JOIN exams e ON r.exam_id = e.id
            WHERE r.student_id = ?
            ORDER BY e.exam_date DESC, r.subject ASC
        `).all(studentId);

        res.json({
            success: true,
            totalResults: results.length,
            results
        });

    } catch (error) {
        console.error("Parent results error:", error);

        res.status(500).json({
            success: false,
            message: "Unable to fetch exam results."
        });
    }
};


// GET CHILD'S FEE DETAILS
const getMyChildFees = (req, res) => {
    try {
        const studentId = Number(req.params.studentId);

        if (!Number.isInteger(studentId) || studentId <= 0) {
            return res.status(400).json({
                success: false,
                message: "Invalid student ID."
            });
        }

        // Verify parent-child relationship
        const student = db.prepare(`
            SELECT id
            FROM students
            WHERE id = ?
            AND parent_user_id = ?
        `).get(studentId, req.user.id);

        if (!student) {
            return res.status(404).json({
                success: false,
                message: "Linked student not found."
            });
        }

        const fees = db.prepare(`
            SELECT
                id,
                fee_type,
                amount,
                paid_amount,
                (amount - paid_amount) AS remaining_amount,
                due_date,
                payment_date,
                payment_status,
                receipt_number
            FROM fees
            WHERE student_id = ?
            ORDER BY due_date DESC
        `).all(studentId);

        const summary = db.prepare(`
            SELECT
                COALESCE(SUM(amount), 0) AS totalFees,
                COALESCE(SUM(paid_amount), 0) AS paidFees,
                COALESCE(SUM(amount - paid_amount), 0) AS pendingFees
            FROM fees
            WHERE student_id = ?
        `).get(studentId);

        res.json({
            success: true,
            summary,
            totalRecords: fees.length,
            fees
        });

    } catch (error) {
        console.error("Parent fees error:", error);

        res.status(500).json({
            success: false,
            message: "Unable to fetch fee details."
        });
    }
};

// GET PARENT PROFILE
const getMyProfile = (req, res) => {
    try {
        const profile = db.prepare(`
            SELECT
                id,
                full_name,
                email,
                phone,
                role,
                created_at
            FROM users
            WHERE id = ?
            AND role = 'parent'
        `).get(req.user.id);

        if (!profile) {
            return res.status(404).json({
                success: false,
                message: "Parent profile not found."
            });
        }

        res.json({
            success: true,
            profile
        });

    } catch (error) {
        console.error("Get parent profile error:", error);

        res.status(500).json({
            success: false,
            message: "Unable to fetch parent profile."
        });
    }
};

module.exports = {
    addParent,
    getAllParents,
    getMyChildren,
    getMyChildAttendance,
    getMyChildResults,
    getMyChildFees,
    updateMyProfile,
    getMyProfile
};
