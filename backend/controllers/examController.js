
const db = require("../config/database");

// CHECK TEACHER CLASS ACCESS
const checkTeacherClass = (userId, classId) => {
    const teacher = db.prepare(`
        SELECT id FROM teachers
        WHERE user_id = ?
    `).get(userId);

    if (!teacher) return false;

    const assignedClass = db.prepare(`
        SELECT id FROM classes
        WHERE id = ? AND class_teacher_id = ?
    `).get(classId, teacher.id);

    return Boolean(assignedClass);
};

// CREATE EXAM
const createExam = (req, res) => {
    try {
        const { examName, classId, examDate, academicSession } = req.body;

        if (!examName || !classId || !examDate || !academicSession) {
            return res.status(400).json({
                success: false,
                message: "All exam details are required."
            });
        }

        const classInfo = db.prepare(`
            SELECT id FROM classes WHERE id = ?
        `).get(Number(classId));

        if (!classInfo) {
            return res.status(404).json({
                success: false,
                message: "Class not found."
            });
        }

        const result = db.prepare(`
            INSERT INTO exams (
                exam_name, class_id, exam_date, academic_session
            )
            VALUES (?, ?, ?, ?)
        `).run(
            examName.trim(),
            Number(classId),
            examDate,
            academicSession.trim()
        );

        res.status(201).json({
            success: true,
            message: "Exam created successfully.",
            examId: result.lastInsertRowid
        });

    } catch (error) {
        console.error("Create exam error:", error);

        res.status(500).json({
            success: false,
            message: "Unable to create exam."
        });
    }
};

// GET ALL EXAMS
const getAllExams = (req, res) => {
    try {
        let query = `
            SELECT
                e.*,
                c.class_name,
                c.section,
                COUNT(DISTINCT r.student_id) AS studentsWithResults
            FROM exams e
            JOIN classes c ON e.class_id = c.id
            LEFT JOIN results r ON e.id = r.exam_id
        `;

        const params = [];

        if (req.user.role === "teacher") {
            const teacher = db.prepare(`
                SELECT id FROM teachers WHERE user_id = ?
            `).get(req.user.id);

            if (!teacher) {
                return res.status(403).json({
                    success: false,
                    message: "Teacher profile not found."
                });
            }

            query += ` WHERE c.class_teacher_id = ?`;
            params.push(teacher.id);
        }

        query += `
            GROUP BY e.id
            ORDER BY e.exam_date DESC
        `;

        const exams = db.prepare(query).all(...params);

        res.json({
            success: true,
            totalExams: exams.length,
            exams
        });

    } catch (error) {
        console.error("Get exams error:", error);

        res.status(500).json({
            success: false,
            message: "Unable to fetch exams."
        });
    }
};

// UPDATE EXAM
const updateExam = (req, res) => {
    try {
        const examId = Number(req.params.id);
        const { examName, classId, examDate, academicSession } = req.body;

        if (!Number.isInteger(examId) || examId <= 0) {
            return res.status(400).json({
                success: false,
                message: "Invalid exam ID."
            });
        }

        if (!examName || !classId || !examDate || !academicSession) {
            return res.status(400).json({
                success: false,
                message: "All exam details are required."
            });
        }

        const exam = db.prepare(`
            SELECT id FROM exams WHERE id = ?
        `).get(examId);

        if (!exam) {
            return res.status(404).json({
                success: false,
                message: "Exam not found."
            });
        }

        const classInfo = db.prepare(`
            SELECT id FROM classes WHERE id = ?
        `).get(Number(classId));

        if (!classInfo) {
            return res.status(404).json({
                success: false,
                message: "Class not found."
            });
        }

        db.prepare(`
            UPDATE exams
            SET exam_name = ?,
                class_id = ?,
                exam_date = ?,
                academic_session = ?
            WHERE id = ?
        `).run(
            examName.trim(),
            Number(classId),
            examDate,
            academicSession.trim(),
            examId
        );

        res.json({
            success: true,
            message: "Exam updated successfully."
        });

    } catch (error) {
        console.error("Update exam error:", error);

        res.status(500).json({
            success: false,
            message: "Unable to update exam."
        });
    }
};

// DELETE EXAM
const deleteExam = (req, res) => {
    try {
        const examId = Number(req.params.id);

        if (!Number.isInteger(examId) || examId <= 0) {
            return res.status(400).json({
                success: false,
                message: "Invalid exam ID."
            });
        }

        const exam = db.prepare(`
            SELECT id FROM exams WHERE id = ?
        `).get(examId);

        if (!exam) {
            return res.status(404).json({
                success: false,
                message: "Exam not found."
            });
        }

        const removeExam = db.transaction(() => {
            db.prepare(`
                DELETE FROM results WHERE exam_id = ?
            `).run(examId);

            db.prepare(`
                DELETE FROM exams WHERE id = ?
            `).run(examId);
        });

        removeExam();

        res.json({
            success: true,
            message: "Exam and its results deleted successfully."
        });

    } catch (error) {
        console.error("Delete exam error:", error);

        res.status(500).json({
            success: false,
            message: "Unable to delete exam."
        });
    }
};

// ADD STUDENT RESULT
const addResult = (req, res) => {
    try {
        const {
            studentId,
            examId,
            subject,
            totalMarks,
            obtainedMarks,
            grade
        } = req.body;

        if (
            !studentId ||
            !examId ||
            !subject ||
            totalMarks === undefined ||
            obtainedMarks === undefined ||
            !grade
        ) {
            return res.status(400).json({
                success: false,
                message: "All result details are required."
            });
        }

        const student = db.prepare(`
            SELECT id, class_id
            FROM students
            WHERE id = ? AND status = 'active'
        `).get(Number(studentId));

        if (!student) {
            return res.status(404).json({
                success: false,
                message: "Active student not found."
            });
        }

        const exam = db.prepare(`
            SELECT id, class_id
            FROM exams
            WHERE id = ?
        `).get(Number(examId));

        if (!exam || exam.class_id !== student.class_id) {
            return res.status(400).json({
                success: false,
                message: "Exam does not belong to the student's class."
            });
        }

        const total = Number(totalMarks);
        const obtained = Number(obtainedMarks);

        if (
            !Number.isFinite(total) ||
            !Number.isFinite(obtained) ||
            total <= 0 ||
            obtained < 0 ||
            obtained > total
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid marks. Obtained marks cannot exceed total marks."
            });
        }

        if (
            req.user.role === "teacher" &&
            !checkTeacherClass(req.user.id, student.class_id)
        ) {
            return res.status(403).json({
                success: false,
                message: "You are not authorized to add results for this class."
            });
        }

        const result = db.prepare(`
            INSERT INTO results (
                student_id,
                exam_id,
                subject,
                total_marks,
                obtained_marks,
                grade
            )
            VALUES (?, ?, ?, ?, ?, ?)
        `).run(
            student.id,
            exam.id,
            subject.trim(),
            total,
            obtained,
            grade.trim()
        );

        res.status(201).json({
            success: true,
            message: "Student result added successfully.",
            resultId: result.lastInsertRowid
        });

    } catch (error) {
        console.error("Add result error:", error);

        if (error.code === "SQLITE_CONSTRAINT_UNIQUE") {
            return res.status(409).json({
                success: false,
                message: "Result for this student, exam and subject already exists."
            });
        }

        res.status(500).json({
            success: false,
            message: "Unable to add student result."
        });
    }
};

// GET ALL RESULTS
const getAllResults = (req, res) => {
    try {
        let query = `
            SELECT
                r.*,
                u.full_name AS student_name,
                s.admission_number,
                e.exam_name,
                e.exam_date,
                c.class_name,
                c.section
            FROM results r
            JOIN students s ON r.student_id = s.id
            JOIN users u ON s.user_id = u.id
            JOIN exams e ON r.exam_id = e.id
            JOIN classes c ON s.class_id = c.id
        `;

        const params = [];

        if (req.user.role === "teacher") {
            const teacher = db.prepare(`
                SELECT id FROM teachers WHERE user_id = ?
            `).get(req.user.id);

            if (!teacher) {
                return res.status(403).json({
                    success: false,
                    message: "Teacher profile not found."
                });
            }

            query += ` WHERE c.class_teacher_id = ?`;
            params.push(teacher.id);
        }

        query += ` ORDER BY e.exam_date DESC, u.full_name ASC`;

        const results = db.prepare(query).all(...params);

        res.json({
            success: true,
            totalResults: results.length,
            results
        });

    } catch (error) {
        console.error("Get results error:", error);

        res.status(500).json({
            success: false,
            message: "Unable to fetch results."
        });
    }
};

// GET STUDENT RESULTS
const getStudentResults = (req, res) => {
    try {
        const studentId = Number(req.params.studentId);

        const student = db.prepare(`
            SELECT id, class_id
            FROM students
            WHERE id = ?
        `).get(studentId);

        if (!student) {
            return res.status(404).json({
                success: false,
                message: "Student not found."
            });
        }

        if (
            req.user.role === "teacher" &&
            !checkTeacherClass(req.user.id, student.class_id)
        ) {
            return res.status(403).json({
                success: false,
                message: "You are not authorized to view these results."
            });
        }

        const results = db.prepare(`
            SELECT
                r.*,
                e.exam_name,
                e.exam_date,
                e.academic_session
            FROM results r
            JOIN exams e ON r.exam_id = e.id
            WHERE r.student_id = ?
            ORDER BY e.exam_date DESC, r.subject ASC
        `).all(studentId);

        res.json({
            success: true,
            studentId,
            totalResults: results.length,
            results
        });

    } catch (error) {
        console.error("Student results error:", error);

        res.status(500).json({
            success: false,
            message: "Unable to fetch student results."
        });
    }
};

// GET CLASS RESULTS FOR AN EXAM
const getClassResults = (req, res) => {
    try {
        const examId = Number(req.params.examId);

        const exam = db.prepare(`
            SELECT
                e.*,
                c.class_name,
                c.section
            FROM exams e
            JOIN classes c ON e.class_id = c.id
            WHERE e.id = ?
        `).get(examId);

        if (!exam) {
            return res.status(404).json({
                success: false,
                message: "Exam not found."
            });
        }

        if (
            req.user.role === "teacher" &&
            !checkTeacherClass(req.user.id, exam.class_id)
        ) {
            return res.status(403).json({
                success: false,
                message: "You are not authorized to view this exam."
            });
        }

        const results = db.prepare(`
            SELECT
                r.*,
                u.full_name AS student_name,
                s.admission_number
            FROM results r
            JOIN students s ON r.student_id = s.id
            JOIN users u ON s.user_id = u.id
            WHERE r.exam_id = ?
            ORDER BY u.full_name ASC, r.subject ASC
        `).all(examId);

        res.json({
            success: true,
            exam,
            totalResults: results.length,
            results
        });

    } catch (error) {
        console.error("Class results error:", error);

        res.status(500).json({
            success: false,
            message: "Unable to fetch class results."
        });
    }
};

// UPDATE RESULT
const updateResult = (req, res) => {
    try {
        const resultId = Number(req.params.id);

        const {
            subject,
            totalMarks,
            obtainedMarks,
            grade
        } = req.body;

        const result = db.prepare(`
            SELECT
                r.id,
                s.class_id
            FROM results r
            JOIN students s ON r.student_id = s.id
            WHERE r.id = ?
        `).get(resultId);

        if (!result) {
            return res.status(404).json({
                success: false,
                message: "Result not found."
            });
        }

        if (
            !subject ||
            totalMarks === undefined ||
            obtainedMarks === undefined ||
            !grade
        ) {
            return res.status(400).json({
                success: false,
                message: "All result details are required."
            });
        }

        const total = Number(totalMarks);
        const obtained = Number(obtainedMarks);

        if (
            !Number.isFinite(total) ||
            !Number.isFinite(obtained) ||
            total <= 0 ||
            obtained < 0 ||
            obtained > total
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid marks."
            });
        }

        if (
            req.user.role === "teacher" &&
            !checkTeacherClass(req.user.id, result.class_id)
        ) {
            return res.status(403).json({
                success: false,
                message: "You are not authorized to update this result."
            });
        }

        db.prepare(`
            UPDATE results
            SET subject = ?,
                total_marks = ?,
                obtained_marks = ?,
                grade = ?
            WHERE id = ?
        `).run(
            subject.trim(),
            total,
            obtained,
            grade.trim(),
            resultId
        );

        res.json({
            success: true,
            message: "Result updated successfully."
        });

    } catch (error) {
        console.error("Update result error:", error);

        res.status(500).json({
            success: false,
            message: "Unable to update result."
        });
    }
};

// DELETE RESULT
const deleteResult = (req, res) => {
    try {
        const resultId = Number(req.params.id);

        const result = db.prepare(`
            SELECT id FROM results WHERE id = ?
        `).get(resultId);

        if (!result) {
            return res.status(404).json({
                success: false,
                message: "Result not found."
            });
        }

        db.prepare(`
            DELETE FROM results WHERE id = ?
        `).run(resultId);

        res.json({
            success: true,
            message: "Result deleted successfully."
        });

    } catch (error) {
        console.error("Delete result error:", error);

        res.status(500).json({
            success: false,
            message: "Unable to delete result."
        });
    }
};

module.exports = {
    createExam,
    getAllExams,
    updateExam,
    deleteExam,
    addResult,
    getAllResults,
    getStudentResults,
    getClassResults,
    updateResult,
    deleteResult
};
