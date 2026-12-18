
const db = require("../config/database");

// =================================
// ADMIN DASHBOARD STATISTICS
// =================================

const getDashboardStats = (req, res) => {
    try {
        const totalStudents = db.prepare(`
            SELECT COUNT(*) AS total
            FROM students
            WHERE status = 'active'
        `).get().total;

        const totalTeachers = db.prepare(`
            SELECT COUNT(*) AS total
            FROM teachers
        `).get().total;

        const totalAdmissions = db.prepare(`
            SELECT COUNT(*) AS total
            FROM admissions
        `).get().total;

        const pendingAdmissions = db.prepare(`
            SELECT COUNT(*) AS total
            FROM admissions
            WHERE LOWER(status) = 'pending'
        `).get().total;

        const totalClasses = db.prepare(`
            SELECT COUNT(*) AS total
            FROM classes
        `).get().total;

        const totalEnquiries = db.prepare(`
            SELECT COUNT(*) AS total
            FROM enquiries
        `).get().total;

        const totalGalleryImages = db.prepare(`
            SELECT COUNT(*) AS total
            FROM gallery
        `).get().total;

        const feeSummary = db.prepare(`
            SELECT
                COALESCE(SUM(amount), 0) AS totalFees,
                COALESCE(SUM(paid_amount), 0) AS collectedFees,
                COALESCE(SUM(
                    CASE
                        WHEN amount > paid_amount THEN amount - paid_amount
                        ELSE 0
                    END
                ), 0) AS pendingFees
            FROM fees
        `).get();

        return res.json({
            success: true,
            dashboard: {
                totalStudents,
                totalTeachers,
                totalAdmissions,
                pendingAdmissions,
                totalClasses,
                totalEnquiries,
                totalGalleryImages,
                fees: feeSummary
            }
        });

    } catch (error) {
        console.error("Dashboard error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to load dashboard statistics."
        });
    }
};

module.exports = { getDashboardStats };
