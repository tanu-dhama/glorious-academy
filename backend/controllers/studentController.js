
const db = require("../config/database");

// =================================
// ADD NEW STUDENT
// =================================

const addStudent = (req, res) => {
    try {
        const {
            fullName,
            email,
            password,
            phone,
            parentUserId,
            admissionNumber,
            dateOfBirth,
            gender,
            classId,
            address,
            admissionDate
        } = req.body;

        if (
            !fullName ||
            !email ||
            !password ||
            !admissionNumber ||
            !classId
        ) {
            return res.status(400).json({
                success: false,
                message: "Required student details are missing."
            });
        }

        if (password.length < 8) {
            return res.status(400).json({
                success: false,
                message: "Password must contain at least 8 characters."
            });
        }

        const normalizedEmail = email.trim().toLowerCase();

        const emailExists = db.prepare(`
            SELECT id FROM users WHERE email = ?
        `).get(normalizedEmail);

        if (emailExists) {
            return res.status(409).json({
                success: false,
                message: "Email is already registered."
            });
        }

        const admissionExists = db.prepare(`
            SELECT id FROM students WHERE admission_number = ?
        `).get(admissionNumber.trim());

        if (admissionExists) {
            return res.status(409).json({
                success: false,
                message: "Admission number already exists."
            });
        }

        const selectedClass = db.prepare(`
            SELECT id FROM classes WHERE id = ?
        `).get(classId);

        if (!selectedClass) {
            return res.status(400).json({
                success: false,
                message: "Selected class does not exist."
            });
        }

        if (parentUserId) {
            const parent = db.prepare(`
                SELECT id FROM users
                WHERE id = ? AND role = 'parent' AND is_active = 1
            `).get(parentUserId);

            if (!parent) {
                return res.status(400).json({
                    success: false,
                    message: "Selected parent account is invalid."
                });
            }
        }

        const bcrypt = require("bcryptjs");
        const hashedPassword = bcrypt.hashSync(password, 12);

        const createStudent = db.transaction(() => {

            const userResult = db.prepare(`
                INSERT INTO users (
                    full_name,
                    email,
                    password,
                    role,
                    phone
                )
                VALUES (?, ?, ?, 'student', ?)
            `).run(
                fullName.trim(),
                normalizedEmail,
                hashedPassword,
                phone || null
            );

            const studentResult = db.prepare(`
                INSERT INTO students (
                    user_id,
                    parent_user_id,
                    admission_number,
                    date_of_birth,
                    gender,
                    class_id,
                    address,
                    admission_date
                )
                VALUES (?, ?, ?, ?, ?, ?, ?, ?)
            `).run(
                userResult.lastInsertRowid,
                parentUserId || null,
                admissionNumber.trim(),
                dateOfBirth || null,
                gender || null,
                classId,
                address || null,
                admissionDate || null
            );

            return studentResult.lastInsertRowid;
        });

        const studentId = createStudent();

        res.status(201).json({
            success: true,
            message: "Student added successfully.",
            studentId
        });

    } catch (error) {
        console.error("Add student error:", error);

        res.status(500).json({
            success: false,
            message: "Unable to add student."
        });
    }
};


// =================================
// GET ALL STUDENTS
// =================================

const getAllStudents = (req, res) => {
    try {
        const students = db.prepare(`
            SELECT
                students.id,
                students.class_id,
                students.admission_number,
                users.full_name,
                users.email,
                users.phone,
                students.date_of_birth,
                students.gender,
                students.address,
                students.admission_date,
                students.status,
                classes.class_name,
                classes.section,
                parents.full_name AS parent_name,
                parents.phone AS parent_phone
            FROM students
            JOIN users ON students.user_id = users.id
            LEFT JOIN classes ON students.class_id = classes.id
            LEFT JOIN users AS parents
                ON students.parent_user_id = parents.id
            ORDER BY students.id DESC
        `).all();

        res.json({
            success: true,
            total: students.length,
            students
        });

    } catch (error) {
        console.error("Get students error:", error);

        res.status(500).json({
            success: false,
            message: "Unable to fetch students."
        });
    }
};


// =================================
// GET SINGLE STUDENT
// =================================

const getStudentById = (req, res) => {
    try {
        const student = db.prepare(`
            SELECT
                students.*,
                users.full_name,
                users.email,
                users.phone,
                classes.class_name,
                classes.section
            FROM students
            JOIN users ON students.user_id = users.id
            LEFT JOIN classes ON students.class_id = classes.id
            WHERE students.id = ?
        `).get(req.params.id);

        if (!student) {
            return res.status(404).json({
                success: false,
                message: "Student not found."
            });
        }

        res.json({
            success: true,
            student
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Unable to fetch student."
        });
    }
};


// =================================
// UPDATE STUDENT
// =================================

const updateStudent = (req, res) => {
    try {
        const {
            fullName,
            email,
            phone,
            dateOfBirth,
            gender,
            classId,
            address,
            admissionDate,
            status
        } = req.body;

        const student = db.prepare(`
            SELECT user_id FROM students WHERE id = ?
        `).get(req.params.id);

        if (!student) {
            return res.status(404).json({
                success: false,
                message: "Student not found."
            });
        }

        if (!fullName || !email || !classId) {
            return res.status(400).json({
                success: false,
                message: "Name, email and class are required."
            });
        }

        const normalizedEmail = email.trim().toLowerCase();

        const emailExists = db.prepare(`
            SELECT id FROM users
            WHERE email = ? AND id != ?
        `).get(normalizedEmail, student.user_id);

        if (emailExists) {
            return res.status(409).json({
                success: false,
                message: "Email is already registered."
            });
        }

        const selectedClass = db.prepare(`
            SELECT id FROM classes WHERE id = ?
        `).get(classId);

        if (!selectedClass) {
            return res.status(400).json({
                success: false,
                message: "Selected class does not exist."
            });
        }

        if (status && !["active", "inactive"].includes(status)) {
            return res.status(400).json({
                success: false,
                message: "Invalid student status."
            });
        }

        const updateStudentRecord = db.transaction(() => {

            db.prepare(`
                UPDATE users
                SET full_name = ?, email = ?, phone = ?
                WHERE id = ?
            `).run(
                fullName.trim(),
                normalizedEmail,
                phone || null,
                student.user_id
            );

            db.prepare(`
                UPDATE students
                SET
                    date_of_birth = ?,
                    gender = ?,
                    class_id = ?,
                    address = ?,
                    admission_date = ?,
                    status = ?
                WHERE id = ?
            `).run(
                dateOfBirth || null,
                gender || null,
                classId,
                address || null,
                admissionDate || null,
                status || "active",
                req.params.id
            );
        });

        updateStudentRecord();

        res.json({
            success: true,
            message: "Student updated successfully."
        });

    } catch (error) {
        console.error("Update student error:", error);

        res.status(500).json({
            success: false,
            message: "Unable to update student."
        });
    }
};


// =================================
// DELETE STUDENT
// =================================

const deleteStudent = (req, res) => {
    try {
        const student = db.prepare(`
            SELECT id, user_id FROM students WHERE id = ?
        `).get(req.params.id);

        if (!student) {
            return res.status(404).json({
                success: false,
                message: "Student not found."
            });
        }

        const deleteStudentRecord = db.transaction(() => {

            db.prepare(`
                DELETE FROM attendance WHERE student_id = ?
            `).run(student.id);

            db.prepare(`
                DELETE FROM results WHERE student_id = ?
            `).run(student.id);

            db.prepare(`
                DELETE FROM fees WHERE student_id = ?
            `).run(student.id);

            db.prepare(`
                DELETE FROM students WHERE id = ?
            `).run(student.id);

            db.prepare(`
                DELETE FROM users WHERE id = ?
            `).run(student.user_id);
        });

        deleteStudentRecord();

        res.json({
            success: true,
            message: "Student deleted successfully."
        });

    } catch (error) {
        console.error("Delete student error:", error);

        res.status(500).json({
            success: false,
            message: "Unable to delete student."
        });
    }
};


// LINK PARENT TO STUDENT
const linkParentToStudent = (req, res) => {
    try {
        const studentId = Number(req.params.id);
        const { parentUserId } = req.body;

        if (!Number.isInteger(studentId) || studentId <= 0) {
            return res.status(400).json({
                success: false,
                message: "Invalid student ID."
            });
        }

        if (!parentUserId) {
            return res.status(400).json({
                success: false,
                message: "Parent user ID is required."
            });
        }

        const student = db.prepare(`
            SELECT id FROM students WHERE id = ?
        `).get(studentId);

        if (!student) {
            return res.status(404).json({
                success: false,
                message: "Student not found."
            });
        }

        const parent = db.prepare(`
            SELECT id FROM users
            WHERE id = ?
            AND role = 'parent'
            AND is_active = 1
        `).get(parentUserId);

        if (!parent) {
            return res.status(404).json({
                success: false,
                message: "Active parent account not found."
            });
        }

        db.prepare(`
            UPDATE students
            SET parent_user_id = ?
            WHERE id = ?
        `).run(parentUserId, studentId);

        res.json({
            success: true,
            message: "Parent linked to student successfully."
        });

    } catch (error) {
        console.error("Parent linking error:", error);

        res.status(500).json({
            success: false,
            message: "Unable to link parent to student."
        });
    }
};



module.exports = {
    addStudent,
    getAllStudents,
    getStudentById,
    updateStudent,
    deleteStudent,
    linkParentToStudent
};
