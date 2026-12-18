const db = require("../config/database");

// MARK STUDENT ATTENDANCE
const markAttendance = (req, res) => {
    try {
        const { studentId, attendanceDate, status } = req.body;

        if (!studentId || !attendanceDate || !status) {
            return res.status(400).json({
                success: false,
                message: "Student ID, attendance date and status are required."
            });
        }

        const validStatuses = [
            "present",
            "absent",
            "late",
            "leave"
        ];

        if (!validStatuses.includes(status)) {
            return res.status(400).json({
                success: false,
                message: "Invalid attendance status."
            });
        }

        // Validate date format
        if (
            !/^\d{4}-\d{2}-\d{2}$/.test(attendanceDate) ||
            !Number.isFinite(Date.parse(attendanceDate)) ||
            new Date(attendanceDate).toISOString().slice(0, 10) !== attendanceDate
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid attendance date. Use YYYY-MM-DD."
            });
        }

        const student = db.prepare(`
            SELECT id, class_id
            FROM students
            WHERE id = ?
            AND status = 'active'
        `).get(studentId);

        if (!student) {
            return res.status(404).json({
                success: false,
                message: "Active student not found."
            });
        }

        // Teachers can mark attendance only for their assigned class
        if (req.user.role === "teacher") {
            const teacherClass = db.prepare(`
                SELECT id
                FROM classes
                WHERE id = ?
                AND class_teacher_id = (
                    SELECT id FROM teachers WHERE user_id = ?
                )
            `).get(student.class_id, req.user.id);

            if (!teacherClass) {
                return res.status(403).json({
                    success: false,
                    message: "You are not authorized to mark attendance for this student."
                });
            }
        }

        // Insert or update attendance
        db.prepare(`
            INSERT INTO attendance (
                student_id,
                attendance_date,
                status,
                marked_by
            )
            VALUES (?, ?, ?, ?)
            ON CONFLICT(student_id, attendance_date)
            DO UPDATE SET
                status = excluded.status,
                marked_by = excluded.marked_by
        `).run(
            studentId,
            attendanceDate,
            status,
            req.user.id
        );

        res.json({
            success: true,
            message: "Attendance marked successfully."
        });

    } catch (error) {
        console.error("Mark attendance error:", error);

        res.status(500).json({
            success: false,
            message: "Unable to mark attendance."
        });
    }
};

// GET ALL ATTENDANCE RECORDS
const getAllAttendance = (req, res) => {
    try {
        const { date, classId, status } = req.query;

        let query = `
            SELECT
                a.id,
                a.student_id,
                a.attendance_date,
                a.status,
                a.marked_by,
                u.full_name AS student_name,
                s.admission_number,
                c.class_name,
                c.section,
                marker.full_name AS marked_by_name
            FROM attendance a
            JOIN students s ON a.student_id = s.id
            JOIN users u ON s.user_id = u.id
            LEFT JOIN classes c ON s.class_id = c.id
            LEFT JOIN users marker ON a.marked_by = marker.id
        `;

        const conditions = [];
        const params = [];

        // Teacher can only view their assigned class
        if (req.user.role === "teacher") {
            conditions.push(`
                c.class_teacher_id = (
                    SELECT id FROM teachers WHERE user_id = ?
                )
            `);
            params.push(req.user.id);
        }

        if (date) {
            conditions.push("a.attendance_date = ?");
            params.push(date);
        }

        if (classId) {
            conditions.push("s.class_id = ?");
            params.push(classId);
        }

        if (status) {
            const validStatuses = [
                "present",
                "absent",
                "late",
                "leave"
            ];

            if (!validStatuses.includes(status)) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid attendance status."
                });
            }

            conditions.push("a.status = ?");
            params.push(status);
        }

        if (conditions.length > 0) {
            query += " WHERE " + conditions.join(" AND ");
        }

        query += " ORDER BY a.attendance_date DESC, u.full_name ASC";

        const attendance = db.prepare(query).all(...params);

        res.json({
            success: true,
            totalRecords: attendance.length,
            attendance
        });

    } catch (error) {
        console.error("Get attendance error:", error);

        res.status(500).json({
            success: false,
            message: "Unable to fetch attendance records."
        });
    }
};

// UPDATE STUDENT ATTENDANCE
const updateAttendance = (req, res) => {
    try {
        const attendanceId = Number(req.params.id);
        const { status } = req.body;

        if (!Number.isInteger(attendanceId) || attendanceId <= 0) {
            return res.status(400).json({
                success: false,
                message: "Invalid attendance ID."
            });
        }

        const validStatuses = [
            "present",
            "absent",
            "late",
            "leave"
        ];

        if (!validStatuses.includes(status)) {
            return res.status(400).json({
                success: false,
                message: "Valid attendance status is required."
            });
        }

        const attendance = db.prepare(`
            SELECT a.id, s.class_id
            FROM attendance a
            JOIN students s ON a.student_id = s.id
            WHERE a.id = ?
        `).get(attendanceId);

        if (!attendance) {
            return res.status(404).json({
                success: false,
                message: "Attendance record not found."
            });
        }

        // Teachers can update only their assigned class
        if (req.user.role === "teacher") {
            const teacherClass = db.prepare(`
                SELECT id
                FROM classes
                WHERE id = ?
                AND class_teacher_id = (
                    SELECT id FROM teachers WHERE user_id = ?
                )
            `).get(attendance.class_id, req.user.id);

            if (!teacherClass) {
                return res.status(403).json({
                    success: false,
                    message: "You are not authorized to update this attendance."
                });
            }
        }

        db.prepare(`
            UPDATE attendance
            SET status = ?,
                marked_by = ?
            WHERE id = ?
        `).run(status, req.user.id, attendanceId);

        res.json({
            success: true,
            message: "Attendance updated successfully."
        });

    } catch (error) {
        console.error("Update attendance error:", error);

        res.status(500).json({
            success: false,
            message: "Unable to update attendance."
        });
    }
};

// DELETE ATTENDANCE RECORD
const deleteAttendance = (req, res) => {
    try {
        const attendanceId = Number(req.params.id);

        if (!Number.isInteger(attendanceId) || attendanceId <= 0) {
            return res.status(400).json({
                success: false,
                message: "Invalid attendance ID."
            });
        }

        const attendance = db.prepare(`
            SELECT id
            FROM attendance
            WHERE id = ?
        `).get(attendanceId);

        if (!attendance) {
            return res.status(404).json({
                success: false,
                message: "Attendance record not found."
            });
        }

        db.prepare(`
            DELETE FROM attendance
            WHERE id = ?
        `).run(attendanceId);

        res.json({
            success: true,
            message: "Attendance record deleted successfully."
        });

    } catch (error) {
        console.error("Delete attendance error:", error);

        res.status(500).json({
            success: false,
            message: "Unable to delete attendance record."
        });
    }
};

// GET STUDENT ATTENDANCE SUMMARY
const getStudentAttendanceSummary = (req, res) => {
    try {
        const studentId = Number(req.params.studentId);
        const { month, year } = req.query;

        if (!Number.isInteger(studentId) || studentId <= 0) {
            return res.status(400).json({
                success: false,
                message: "Invalid student ID."
            });
        }

        const student = db.prepare(`
            SELECT
                s.id,
                s.class_id,
                s.admission_number,
                u.full_name AS student_name,
                c.class_name,
                c.section
            FROM students s
            JOIN users u ON s.user_id = u.id
            LEFT JOIN classes c ON s.class_id = c.id
            WHERE s.id = ?
        `).get(studentId);

        if (!student) {
            return res.status(404).json({
                success: false,
                message: "Student not found."
            });
        }

        // Teachers can only view their assigned class
        if (req.user.role === "teacher") {
            const teacherClass = db.prepare(`
                SELECT id
                FROM classes
                WHERE id = ?
                AND class_teacher_id = (
                    SELECT id FROM teachers WHERE user_id = ?
                )
            `).get(student.class_id, req.user.id);

            if (!teacherClass) {
                return res.status(403).json({
                    success: false,
                    message: "You are not authorized to view this student's attendance."
                });
            }
        }

        let conditions = ["student_id = ?"];
        let params = [studentId];

        if (month !== undefined || year !== undefined) {
            const numericMonth = Number(month);
            const numericYear = Number(year);

            if (
                !/^\d{1,2}$/.test(String(month)) ||
                !/^\d{4}$/.test(String(year)) ||
                numericMonth < 1 ||
                numericMonth > 12 ||
                numericYear < 2000 ||
                numericYear > 2100
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Provide a valid month (1-12) and year (2000-2100)."
                });
            }

            const monthString = String(numericMonth).padStart(2, "0");

            conditions.push("strftime('%Y-%m', attendance_date) = ?");
            params.push(`${numericYear}-${monthString}`);
        }

        const summary = db.prepare(`
            SELECT
                COUNT(*) AS totalDays,
                COALESCE(SUM(CASE WHEN status = 'present' THEN 1 ELSE 0 END), 0) AS presentDays,
                COALESCE(SUM(CASE WHEN status = 'absent' THEN 1 ELSE 0 END), 0) AS absentDays,
                COALESCE(SUM(CASE WHEN status = 'late' THEN 1 ELSE 0 END), 0) AS lateDays,
                COALESCE(SUM(CASE WHEN status = 'leave' THEN 1 ELSE 0 END), 0) AS leaveDays
            FROM attendance
            WHERE ${conditions.join(" AND ")}
        `).get(...params);

        res.json({
            success: true,
            student,
            summary
        });

    } catch (error) {
        console.error("Attendance summary error:", error);

        res.status(500).json({
            success: false,
            message: "Unable to generate attendance summary."
        });
    }
};

// GET CLASS-WISE ATTENDANCE REPORT
const getClassAttendanceReport = (req, res) => {
    try {
        const classId = Number(req.params.classId);
        const { month, year } = req.query;

        if (!Number.isInteger(classId) || classId <= 0) {
            return res.status(400).json({
                success: false,
                message: "Invalid class ID."
            });
        }

        const classInfo = db.prepare(`
            SELECT id, class_name, section, class_teacher_id
            FROM classes
            WHERE id = ?
        `).get(classId);

        if (!classInfo) {
            return res.status(404).json({
                success: false,
                message: "Class not found."
            });
        }

        // Teachers can only view their assigned class
        if (req.user.role === "teacher") {
            const teacher = db.prepare(`
                SELECT id
                FROM teachers
                WHERE user_id = ?
            `).get(req.user.id);

            if (!teacher || classInfo.class_teacher_id !== teacher.id) {
                return res.status(403).json({
                    success: false,
                    message: "You are not authorized to view this class."
                });
            }
        }

        let dateCondition = "";
        const params = [];

if (month !== undefined || year !== undefined) {
    const numericMonth = Number(month);
    const numericYear = Number(year);

    if (
        !/^\d{1,2}$/.test(String(month)) ||
        !/^\d{4}$/.test(String(year)) ||
        numericMonth < 1 ||
        numericMonth > 12 ||
        numericYear < 2000 ||
        numericYear > 2100
    ) {
        return res.status(400).json({
            success: false,
            message: "Provide a valid month and year."
        });
    }

    const monthString = String(numericMonth).padStart(2, "0");

    dateCondition = `
        AND strftime('%Y-%m', a.attendance_date) = ?
    `;

    params.push(`${numericYear}-${monthString}`);
}

params.push(classId);

        const students = db.prepare(`
            SELECT
                s.id AS student_id,
                s.admission_number,
                u.full_name AS student_name,

                COUNT(a.id) AS totalDays,

                COALESCE(SUM(
                    CASE WHEN a.status = 'present' THEN 1 ELSE 0 END
                ), 0) AS presentDays,

                COALESCE(SUM(
                    CASE WHEN a.status = 'absent' THEN 1 ELSE 0 END
                ), 0) AS absentDays,

                COALESCE(SUM(
                    CASE WHEN a.status = 'late' THEN 1 ELSE 0 END
                ), 0) AS lateDays,

                COALESCE(SUM(
                    CASE WHEN a.status = 'leave' THEN 1 ELSE 0 END
                ), 0) AS leaveDays

            FROM students s
            JOIN users u ON s.user_id = u.id

            LEFT JOIN attendance a
                ON a.student_id = s.id
                ${dateCondition}

            WHERE s.class_id = ?
            AND s.status = 'active'

            GROUP BY s.id, s.admission_number, u.full_name
            ORDER BY u.full_name ASC
`).all(...params);         

        const report = students.map(student => ({
            ...student,
            attendancePercentage: student.totalDays > 0
                ? Number((
                    (student.presentDays + student.lateDays)
                    / student.totalDays * 100
                ).toFixed(2))
                : 0
        }));

        res.json({
            success: true,
            class: classInfo,
            totalStudents: report.length,
            report
        });

    } catch (error) {
        console.error("Class attendance report error:", error);

        res.status(500).json({
            success: false,
            message: "Unable to generate class attendance report."
        });
    }
};

// GET DATE-WISE CLASS ATTENDANCE REPORT
const getClassAttendanceByDate = (req, res) => {
    try {
        const classId = Number(req.params.classId);
        const { date } = req.query;

        if (!Number.isInteger(classId) || classId <= 0) {
            return res.status(400).json({
                success: false,
                message: "Invalid class ID."
            });
        }

        if (
            !date ||
            !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
            new Date(`${date}T00:00:00.000Z`).toISOString().slice(0, 10) !== date
        ) {
            return res.status(400).json({
                success: false,
                message: "Provide a valid date in YYYY-MM-DD format."
            });
        }

        const classInfo = db.prepare(`
            SELECT id, class_name, section, class_teacher_id
            FROM classes
            WHERE id = ?
        `).get(classId);

        if (!classInfo) {
            return res.status(404).json({
                success: false,
                message: "Class not found."
            });
        }

        // Teachers can only view their assigned class
        if (req.user.role === "teacher") {
            const teacher = db.prepare(`
                SELECT id
                FROM teachers
                WHERE user_id = ?
            `).get(req.user.id);

            if (!teacher || classInfo.class_teacher_id !== teacher.id) {
                return res.status(403).json({
                    success: false,
                    message: "You are not authorized to view this class."
                });
            }
        }

        const students = db.prepare(`
            SELECT
                s.id AS student_id,
                s.admission_number,
                u.full_name AS student_name,
                a.id AS attendance_id,
                a.attendance_date,
                a.status AS attendance_status,
                a.marked_by,
                marker.full_name AS marked_by_name

            FROM students s

            JOIN users u
                ON s.user_id = u.id

            LEFT JOIN attendance a
                ON a.student_id = s.id
                AND a.attendance_date = ?

            LEFT JOIN users marker
                ON a.marked_by = marker.id

            WHERE s.class_id = ?
            AND s.status = 'active'

            ORDER BY u.full_name ASC
        `).all(date, classId);

        const summary = {
            totalStudents: students.length,
            present: students.filter(s => s.attendance_status === "present").length,
            absent: students.filter(s => s.attendance_status === "absent").length,
            late: students.filter(s => s.attendance_status === "late").length,
            leave: students.filter(s => s.attendance_status === "leave").length,
            notMarked: students.filter(s => !s.attendance_status).length
        };

        res.json({
            success: true,
            class: classInfo,
            date,
            summary,
            students
        });

    } catch (error) {
        console.error("Date-wise class attendance error:", error);

        res.status(500).json({
            success: false,
            message: "Unable to generate date-wise attendance report."
        });
    }
};

// BULK MARK ATTENDANCE
const markBulkAttendance = (req, res) => {
    try {
        const { attendanceDate, classId, attendance } = req.body;

        if (!attendanceDate || !classId || !Array.isArray(attendance) || attendance.length === 0) {
            return res.status(400).json({
                success: false,
                message: "Attendance date, class ID and attendance records are required."
            });
        }

        if (
            !/^\d{4}-\d{2}-\d{2}$/.test(attendanceDate) ||
            new Date(`${attendanceDate}T00:00:00.000Z`).toISOString().slice(0, 10) !== attendanceDate
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid attendance date."
            });
        }

        const numericClassId = Number(classId);

        if (!Number.isInteger(numericClassId) || numericClassId <= 0) {
            return res.status(400).json({
                success: false,
                message: "Invalid class ID."
            });
        }

        const classInfo = db.prepare(`
            SELECT id, class_name, section, class_teacher_id
            FROM classes
            WHERE id = ?
        `).get(numericClassId);

        if (!classInfo) {
            return res.status(404).json({
                success: false,
                message: "Class not found."
            });
        }

        // Teachers can only mark attendance for their assigned class
        if (req.user.role === "teacher") {
            const teacher = db.prepare(`
                SELECT id
                FROM teachers
                WHERE user_id = ?
            `).get(req.user.id);

            if (!teacher || classInfo.class_teacher_id !== teacher.id) {
                return res.status(403).json({
                    success: false,
                    message: "You are not authorized to mark attendance for this class."
                });
            }
        }

        const allowedStatuses = ["present", "absent", "late", "leave"];

        const seenStudentIds = new Set();

        for (const record of attendance) {
            const studentId = Number(record.studentId);

            if (
                !Number.isInteger(studentId) ||
                studentId <= 0 ||
                !allowedStatuses.includes(record.status) ||
                seenStudentIds.has(studentId)
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid or duplicate student attendance record."
                });
            }

            seenStudentIds.add(studentId);

            const student = db.prepare(`
                SELECT id
                FROM students
                WHERE id = ?
                AND class_id = ?
                AND status = 'active'
            `).get(studentId, numericClassId);

            if (!student) {
                return res.status(400).json({
                    success: false,
                    message: `Student ID ${studentId} does not belong to this active class.`
                });
            }
        }

        const saveAttendance = db.transaction(() => {
            const statement = db.prepare(`
                INSERT INTO attendance (
                    student_id,
                    attendance_date,
                    status,
                    marked_by
                )
                VALUES (?, ?, ?, ?)
                ON CONFLICT(student_id, attendance_date)
                DO UPDATE SET
                    status = excluded.status,
                    marked_by = excluded.marked_by
            `);

            for (const record of attendance) {
                statement.run(
                    Number(record.studentId),
                    attendanceDate,
                    record.status,
                    req.user.id
                );
            }
        });

        saveAttendance();

        res.json({
            success: true,
            message: "Bulk attendance marked successfully.",
            classId: numericClassId,
            attendanceDate,
            totalMarked: attendance.length
        });

    } catch (error) {
        console.error("Bulk attendance error:", error);

        res.status(500).json({
            success: false,
            message: "Unable to mark bulk attendance."
        });
    }
};

module.exports = {
    markAttendance,
    getAllAttendance,
    updateAttendance,
    deleteAttendance,
    getStudentAttendanceSummary,
    getClassAttendanceReport,
    getClassAttendanceByDate,
    markBulkAttendance
};