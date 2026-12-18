
const db = require("./database");

// =================================
// CREATE DATABASE TABLES
// =================================

db.exec(`

    -- USER ACCOUNTS
    CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        full_name TEXT NOT NULL,
        email TEXT NOT NULL UNIQUE,
        password TEXT NOT NULL,
        role TEXT NOT NULL CHECK (
            role IN ('admin', 'teacher', 'student', 'parent')
        ),
        phone TEXT,
        is_active INTEGER DEFAULT 1,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    -- CLASSES
CREATE TABLE IF NOT EXISTS classes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    class_name TEXT NOT NULL,
    section TEXT NOT NULL,
    class_teacher_id INTEGER,
    FOREIGN KEY (class_teacher_id) REFERENCES teachers(id),
    UNIQUE (class_name, section)
);

    -- STUDENTS
    CREATE TABLE IF NOT EXISTS students (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER UNIQUE,
        parent_user_id INTEGER,
        admission_number TEXT NOT NULL UNIQUE,
        date_of_birth TEXT,
        gender TEXT,
        class_id INTEGER,
        address TEXT,
        admission_date TEXT,
        status TEXT DEFAULT 'active',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id),
        FOREIGN KEY (parent_user_id) REFERENCES users(id),
        FOREIGN KEY (class_id) REFERENCES classes(id)
    );

    -- TEACHERS
    CREATE TABLE IF NOT EXISTS teachers (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER NOT NULL UNIQUE,
        qualification TEXT,
        subject TEXT,
        joining_date TEXT,
        FOREIGN KEY (user_id) REFERENCES users(id)
    );

    -- ONLINE ADMISSIONS
    CREATE TABLE IF NOT EXISTS admissions (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        student_name TEXT NOT NULL,
        date_of_birth TEXT,
        gender TEXT,
        applying_class TEXT NOT NULL,
        parent_name TEXT NOT NULL,
        phone TEXT NOT NULL,
        email TEXT,
        address TEXT,
        document_path TEXT,
        status TEXT DEFAULT 'pending',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    -- ATTENDANCE
    CREATE TABLE IF NOT EXISTS attendance (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        student_id INTEGER NOT NULL,
        attendance_date TEXT NOT NULL,
        status TEXT NOT NULL CHECK (
            status IN ('present', 'absent', 'late', 'leave')
        ),
        marked_by INTEGER,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(student_id, attendance_date),
        FOREIGN KEY (student_id) REFERENCES students(id),
        FOREIGN KEY (marked_by) REFERENCES users(id)
    );

    -- EXAMS
    CREATE TABLE IF NOT EXISTS exams (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        exam_name TEXT NOT NULL,
        class_id INTEGER,
        exam_date TEXT,
        academic_session TEXT,
        FOREIGN KEY (class_id) REFERENCES classes(id)
    );

    -- RESULTS
    CREATE TABLE IF NOT EXISTS results (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        student_id INTEGER NOT NULL,
        exam_id INTEGER NOT NULL,
        subject TEXT NOT NULL,
        total_marks REAL NOT NULL,
        obtained_marks REAL NOT NULL,
        grade TEXT,
        FOREIGN KEY (student_id) REFERENCES students(id),
        FOREIGN KEY (exam_id) REFERENCES exams(id),
        UNIQUE(student_id, exam_id, subject)
    );

    -- FEE RECORDS
    CREATE TABLE IF NOT EXISTS fees (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        student_id INTEGER NOT NULL,
        fee_type TEXT NOT NULL,
        amount REAL NOT NULL,
        paid_amount REAL DEFAULT 0,
        due_date TEXT,
        payment_date TEXT,
        payment_status TEXT DEFAULT 'pending',
        receipt_number TEXT UNIQUE,
        FOREIGN KEY (student_id) REFERENCES students(id)
    );

    -- NOTICES AND EVENTS
    CREATE TABLE IF NOT EXISTS notices (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        title TEXT NOT NULL,
        description TEXT NOT NULL,
        category TEXT,
        publish_date TEXT,
        created_by INTEGER,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (created_by) REFERENCES users(id)
    );

    -- ONLINE ENQUIRIES
    CREATE TABLE IF NOT EXISTS enquiries (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        full_name TEXT NOT NULL,
        email TEXT,
        phone TEXT NOT NULL,
        subject TEXT,
        message TEXT,
        status TEXT DEFAULT 'new',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    -- GALLERY
    CREATE TABLE IF NOT EXISTS gallery (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        title TEXT NOT NULL,
        image_path TEXT NOT NULL,
        category TEXT,
        uploaded_by INTEGER,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (uploaded_by) REFERENCES users(id)
    );

`);


 // =================================
 // CLASSES TABLE MIGRATION
 // =================================

const classForeignKeys = db.prepare(
    "PRAGMA foreign_key_list(classes)"
).all();

const classTeacherForeignKey = classForeignKeys.find(
    fk => fk.from === "class_teacher_id"
);

if (classTeacherForeignKey?.table !== "teachers") {

    db.pragma("foreign_keys = OFF");

    try {
        const migrateClasses = db.transaction(() => {

            db.exec(`
                CREATE TABLE classes_new (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    class_name TEXT NOT NULL,
                    section TEXT NOT NULL,
                    class_teacher_id INTEGER,
                    FOREIGN KEY (class_teacher_id)
                        REFERENCES teachers(id),
                    UNIQUE (class_name, section)
                );

                INSERT INTO classes_new (
                    id,
                    class_name,
                    section,
                    class_teacher_id
                )
                SELECT
                    id,
                    class_name,
                    COALESCE(section, 'A'),
                    class_teacher_id
                FROM classes;

                DROP TABLE classes;

                ALTER TABLE classes_new RENAME TO classes;
            `);
        });

        migrateClasses();

        console.log("Classes table migration completed.");

    } finally {
        db.pragma("foreign_keys = ON");
    }
}


console.log("All Glorious Academy database tables created successfully!");

module.exports = db;
