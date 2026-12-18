
const db = require("../config/database");
const bcrypt = require("bcryptjs");

// Add New Teacher
const addTeacher = (req, res) => {
    try {
        const {
            fullName,
            email,
            password,
            phone,
            qualification,
            subject,
            joiningDate
        } = req.body;

        if (!fullName || !email || !password || !qualification || !subject) {
            return res.status(400).json({
                success: false,
                message: "Please provide all required teacher details."
            });
        }

        if (password.length < 8) {
            return res.status(400).json({
                success: false,
                message: "Password must contain at least 8 characters."
            });
        }

        const normalizedEmail = email.trim().toLowerCase();

        const existingUser = db.prepare(
            "SELECT id FROM users WHERE email = ?"
        ).get(normalizedEmail);

        if (existingUser) {
            return res.status(409).json({
                success: false,
                message: "Email is already registered."
            });
        }

        const hashedPassword = bcrypt.hashSync(password, 12);

        const createTeacher = db.transaction(() => {
            const userResult = db.prepare(`
                INSERT INTO users (
                    full_name, email, password, role, phone
                )
                VALUES (?, ?, ?, 'teacher', ?)
            `).run(
                fullName.trim(),
                normalizedEmail,
                hashedPassword,
                phone || null
            );

            const teacherResult = db.prepare(`
                INSERT INTO teachers (
                    user_id, qualification, subject, joining_date
                )
                VALUES (?, ?, ?, ?)
            `).run(
                userResult.lastInsertRowid,
                qualification.trim(),
                subject.trim(),
                joiningDate || null
            );

            return teacherResult.lastInsertRowid;
        });

        const teacherId = createTeacher();

        res.status(201).json({
            success: true,
            message: "Teacher added successfully.",
            teacherId
        });

    } catch (error) {
        console.error("Add teacher error:", error);

        res.status(500).json({
            success: false,
            message: "Unable to add teacher."
        });
    }
};


// Get All Teachers
const getAllTeachers = (req, res) => {
    try {
        const teachers = db.prepare(`
            SELECT
                t.id,
                t.user_id,
                t.qualification,
                t.subject,
                t.joining_date,
                u.full_name,
                u.email,
                u.phone,
                u.is_active
            FROM teachers t
            INNER JOIN users u ON t.user_id = u.id
            ORDER BY t.id DESC
        `).all();

        res.json({
            success: true,
            total: teachers.length,
            teachers
        });

    } catch (error) {
        console.error("Get teachers error:", error);

        res.status(500).json({
            success: false,
            message: "Unable to fetch teachers."
        });
    }
};


// Get Single Teacher
const getTeacherById = (req, res) => {
    try {
        const teacher = db.prepare(`
            SELECT
                t.id,
                t.user_id,
                t.qualification,
                t.subject,
                t.joining_date,
                u.full_name,
                u.email,
                u.phone,
                u.is_active
            FROM teachers t
            INNER JOIN users u ON t.user_id = u.id
            WHERE t.id = ?
        `).get(req.params.id);

        if (!teacher) {
            return res.status(404).json({
                success: false,
                message: "Teacher not found."
            });
        }

        res.json({
            success: true,
            teacher
        });

    } catch (error) {
        console.error("Get teacher error:", error);

        res.status(500).json({
            success: false,
            message: "Unable to fetch teacher."
        });
    }
};


// Update Teacher
const updateTeacher = (req, res) => {
    try {
        const {
            fullName,
            email,
            phone,
            qualification,
            subject,
            joiningDate,
            isActive
        } = req.body;

        const teacher = db.prepare(`
            SELECT user_id FROM teachers WHERE id = ?
        `).get(req.params.id);

        if (!teacher) {
            return res.status(404).json({
                success: false,
                message: "Teacher not found."
            });
        }

        if (!fullName || !email || !qualification || !subject) {
            return res.status(400).json({
                success: false,
                message: "Please provide all required teacher details."
            });
        }

        const normalizedEmail = email.trim().toLowerCase();

        const existingUser = db.prepare(`
            SELECT id FROM users
            WHERE email = ? AND id != ?
        `).get(normalizedEmail, teacher.user_id);

        if (existingUser) {
            return res.status(409).json({
                success: false,
                message: "Email is already registered."
            });
        }

        const update = db.transaction(() => {
            db.prepare(`
                UPDATE users
                SET full_name = ?, email = ?, phone = ?
                WHERE id = ?
            `).run(
                fullName.trim(),
                normalizedEmail,
                phone || null,
                teacher.user_id
            );

            db.prepare(`
                UPDATE teachers
                SET qualification = ?,
                    subject = ?,
                    joining_date = ?
                WHERE id = ?
            `).run(
                qualification.trim(),
                subject.trim(),
                joiningDate || null,
                req.params.id
            );

            if (typeof isActive === "number" &&
                (isActive === 0 || isActive === 1)) {
                db.prepare(`
                    UPDATE users SET is_active = ? WHERE id = ?
                `).run(isActive, teacher.user_id);
            }
        });

        update();

        res.json({
            success: true,
            message: "Teacher updated successfully."
        });

    } catch (error) {
        console.error("Update teacher error:", error);

        res.status(500).json({
            success: false,
            message: "Unable to update teacher."
        });
    }
};


// Delete Teacher (Soft Delete)
const deleteTeacher = (req, res) => {
    try {
        const teacher = db.prepare(`
            SELECT user_id FROM teachers WHERE id = ?
        `).get(req.params.id);

        if (!teacher) {
            return res.status(404).json({
                success: false,
                message: "Teacher not found."
            });
        }

        db.prepare(`
            UPDATE users
            SET is_active = 0
            WHERE id = ? AND role = 'teacher'
        `).run(teacher.user_id);

        res.json({
            success: true,
            message: "Teacher deactivated successfully."
        });

    } catch (error) {
        console.error("Delete teacher error:", error);

        res.status(500).json({
            success: false,
            message: "Unable to deactivate teacher."
        });
    }
};


module.exports = {
    addTeacher,
    getAllTeachers,
    getTeacherById,
    updateTeacher,
    deleteTeacher
};
