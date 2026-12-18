
const db = require("../config/database");

// Add New Class
const addClass = (req, res) => {
    try {
        const { className, section, classTeacherId } = req.body;

        if (!className || !section) {
            return res.status(400).json({
                success: false,
                message: "Class name and section are required."
            });
        }

        const existingClass = db.prepare(`
            SELECT id FROM classes
            WHERE class_name = ? AND section = ?
        `).get(className.trim(), section.trim());

        if (existingClass) {
            return res.status(409).json({
                success: false,
                message: "This class and section already exist."
            });
        }

        if (classTeacherId) {
            const teacher = db.prepare(`
                SELECT t.id
                FROM teachers t
                INNER JOIN users u ON t.user_id = u.id
                WHERE t.id = ?
                AND u.role = 'teacher'
                AND u.is_active = 1
            `).get(classTeacherId);

            if (!teacher) {
                return res.status(404).json({
                    success: false,
                    message: "Teacher not found."
                });
            }
        }

        const result = db.prepare(`
            INSERT INTO classes (class_name, section, class_teacher_id)
            VALUES (?, ?, ?)
        `).run(
            className.trim(),
            section.trim(),
            classTeacherId || null
        );

        res.status(201).json({
            success: true,
            message: "Class created successfully.",
            classId: result.lastInsertRowid
        });

    } catch (error) {
        console.error("Add class error:", error);

        res.status(500).json({
            success: false,
            message: "Unable to create class."
        });
    }
};


// Get All Classes
const getAllClasses = (req, res) => {
    try {
        const classes = db.prepare(`
            SELECT
                c.id,
                c.class_name,
                c.section,
                c.class_teacher_id,
                u.full_name AS class_teacher,
                COUNT(s.id) AS total_students
            FROM classes c
            LEFT JOIN teachers t ON c.class_teacher_id = t.id
            LEFT JOIN users u ON t.user_id = u.id
            LEFT JOIN students s ON s.class_id = c.id
                AND s.status = 'active'
            GROUP BY c.id
            ORDER BY c.class_name, c.section
        `).all();
       

        res.json({
            success: true,
            total: classes.length,
            classes
        });

    } catch (error) {
        console.error("Get classes error:", error);

        res.status(500).json({
            success: false,
            message: "Unable to fetch classes."
        });
    }
};


// Update Class
const updateClass = (req, res) => {
    try {
        const { id } = req.params;
        const { className, section, classTeacherId } = req.body;

        if (!className || !section) {
            return res.status(400).json({
                success: false,
                message: "Class name and section are required."
            });
        }

        const existing = db.prepare(`
            SELECT id FROM classes WHERE id = ?
        `).get(id);

        if (!existing) {
            return res.status(404).json({
                success: false,
                message: "Class not found."
            });
        }

        const duplicate = db.prepare(`
            SELECT id FROM classes
            WHERE class_name = ?
            AND section = ?
            AND id != ?
        `).get(className.trim(), section.trim(), id);

        if (duplicate) {
            return res.status(409).json({
                success: false,
                message: "This class and section already exist."
            });
        }

        if (classTeacherId) {
            const teacher = db.prepare(`
    SELECT t.id
    FROM teachers t
    INNER JOIN users u ON t.user_id = u.id
    WHERE t.id = ?
    AND u.role = 'teacher'
    AND u.is_active = 1
`).get(classTeacherId);

            if (!teacher) {
                return res.status(404).json({
                    success: false,
                    message: "Teacher not found."
                });
            }
        }

        db.prepare(`
            UPDATE classes
            SET class_name = ?,
                section = ?,
                class_teacher_id = ?
            WHERE id = ?
        `).run(
            className.trim(),
            section.trim(),
            classTeacherId || null,
            id
        );

        res.json({
            success: true,
            message: "Class updated successfully."
        });

    } catch (error) {
        console.error("Update class error:", error);

        res.status(500).json({
            success: false,
            message: "Unable to update class."
        });
    }
};


// Assign / Change Class Teacher
const assignClassTeacher = (req, res) => {
    try {
        const { id } = req.params;
        const { classTeacherId } = req.body;

        const classData = db.prepare(`
            SELECT id FROM classes WHERE id = ?
        `).get(id);

        if (!classData) {
            return res.status(404).json({
                success: false,
                message: "Class not found."
            });
        }

        if (classTeacherId) {
            const teacher = db.prepare(`
    SELECT t.id
    FROM teachers t
    INNER JOIN users u ON t.user_id = u.id
    WHERE t.id = ?
    AND u.role = 'teacher'
    AND u.is_active = 1
`).get(classTeacherId);;

            if (!teacher) {
                return res.status(404).json({
                    success: false,
                    message: "Teacher not found."
                });
            }
        }

        db.prepare(`
            UPDATE classes
            SET class_teacher_id = ?
            WHERE id = ?
        `).run(classTeacherId || null, id);

        res.json({
            success: true,
            message: "Class teacher assigned successfully."
        });

    } catch (error) {
        console.error("Assign class teacher error:", error);

        res.status(500).json({
            success: false,
            message: "Unable to assign class teacher."
        });
    }
};


// Delete Class
const deleteClass = (req, res) => {
    try {
        const { id } = req.params;

        const classData = db.prepare(`
            SELECT id FROM classes WHERE id = ?
        `).get(id);

        if (!classData) {
            return res.status(404).json({
                success: false,
                message: "Class not found."
            });
        }

        const students = db.prepare(`
            SELECT COUNT(*) AS total
            FROM students
            WHERE class_id = ?
        `).get(id);

        if (students.total > 0) {
            return res.status(409).json({
                success: false,
                message: "This class has students assigned. Remove or transfer them before deleting the class."
            });
        }

        db.prepare(`
            DELETE FROM classes WHERE id = ?
        `).run(id);

        res.json({
            success: true,
            message: "Class deleted successfully."
        });

    } catch (error) {
        console.error("Delete class error:", error);

        res.status(500).json({
            success: false,
            message: "Unable to delete class."
        });
    }
};


module.exports = {
    addClass,
    getAllClasses,
    updateClass,
    assignClassTeacher,
    deleteClass
};
