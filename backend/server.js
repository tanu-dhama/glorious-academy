
const express = require("express");
const cors = require("cors");
const dotenv = require("dotenv");
const path = require("path");

dotenv.config();
const db = require("./config/database");
const authRoutes = require("./routes/authRoutes");
const adminRoutes = require("./routes/adminRoutes");
const dashboardRoutes = require("./routes/dashboardRoutes");
const studentRoutes = require("./routes/studentRoutes");
const classRoutes = require("./routes/classRoutes");
const teacherRoutes = require("./routes/teacherRoutes");
const admissionRoutes = require("./routes/admissionRoutes");
const parentRoutes = require("./routes/parentRoutes");
const attendanceRoutes = require("./routes/attendanceRoutes");
const examRoutes = require("./routes/examRoutes");
const resultRoutes = require("./routes/resultRoutes");
const feeRoutes = require("./routes/feeRoutes");
const noticeRoutes = require("./routes/noticeRoutes");
const enquiryRoutes = require("./routes/enquiryRoutes");
const galleryRoutes = require("./routes/galleryRoutes");
require("./config/initDatabase");

const app = express();

// =================================
// MIDDLEWARE
// =================================

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
// Authentication Routes
app.use("/api/auth", authRoutes);

// Admin Setup Routes
app.use("/api/admin", adminRoutes);
// Admin Dashboard Routes
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/students", studentRoutes);
app.use("/api/classes", classRoutes);
app.use("/api/teachers", teacherRoutes);
app.use("/api/admissions", admissionRoutes);
app.use("/api/parents", parentRoutes);
app.use("/api/attendance", attendanceRoutes);
app.use("/api/exams", examRoutes);
app.use("/api/results", resultRoutes);
app.use("/api/fees", feeRoutes);
app.use("/api/notices", noticeRoutes);
app.use("/api/enquiries", enquiryRoutes);
app.use("/api/gallery", galleryRoutes);

// Serve uploaded files
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

// =================================
// TEST ROUTE
// =================================

app.get("/", (req, res) => {
    res.json({
        success: true,
        message: "Glorious Academy API is running!"
    });
});


// =================================
// DATABASE STATUS API
// =================================

app.get("/api/health", (req, res) => {
    try {
        const tables = db.prepare(`
            SELECT name
            FROM sqlite_master
            WHERE type = 'table'
            AND name NOT LIKE 'sqlite_%'
            ORDER BY name
        `).all();

        res.json({
            success: true,
            database: "connected",
            totalTables: tables.length,
            tables: tables.map(table => table.name)
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Database check failed"
        });
    }
});


// =================================
// SERVER
// =================================

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
    console.log(`Glorious Academy server running on port ${PORT}`);
});
