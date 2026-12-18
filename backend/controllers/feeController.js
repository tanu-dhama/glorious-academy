
const db = require("../config/database");

// Add a new fee record
const addFee = (req, res) => {
    try {
        const {
            studentId,
            feeType,
            amount,
            dueDate
        } = req.body;

        if (!studentId || !feeType || amount === undefined || !dueDate) {
            return res.status(400).json({
                success: false,
                message: "Student, fee type, amount and due date are required."
            });
        }

        const feeAmount = Number(amount);

        if (!Number.isInteger(Number(studentId)) ||
            Number(studentId) <= 0 ||
            !Number.isFinite(feeAmount) ||
            feeAmount <= 0) {
            return res.status(400).json({
                success: false,
                message: "Enter a valid student ID and fee amount."
            });
        }

        const student = db.prepare(`
            SELECT id FROM students
            WHERE id = ? AND status = 'active'
        `).get(Number(studentId));

        if (!student) {
            return res.status(404).json({
                success: false,
                message: "Active student not found."
            });
        }

        const result = db.prepare(`
            INSERT INTO fees (
                student_id,
                fee_type,
                amount,
                paid_amount,
                due_date,
                payment_status
            )
            VALUES (?, ?, ?, 0, ?, 'pending')
        `).run(
            Number(studentId),
            feeType.trim(),
            feeAmount,
            dueDate
        );

        return res.status(201).json({
            success: true,
            message: "Fee record created successfully.",
            feeId: Number(result.lastInsertRowid)
        });

    } catch (error) {
        console.error("Add Fee Error:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to create fee record."
        });
    }
};


// Get all fee records
const getAllFees = (req, res) => {
    try {
        const { studentId, status, classId } = req.query;

        let query = `
            SELECT
                f.*,
                u.full_name AS student_name,
                s.admission_number,
                c.class_name,
                c.section,
                (f.amount - f.paid_amount) AS remaining_amount
            FROM fees f
            JOIN students s ON f.student_id = s.id
            JOIN users u ON s.user_id = u.id
            JOIN classes c ON s.class_id = c.id
            WHERE 1 = 1
        `;

        const params = [];

        if (studentId) {
            query += " AND f.student_id = ?";
            params.push(Number(studentId));
        }

        if (status) {
            query += " AND f.payment_status = ?";
            params.push(status);
        }

        if (classId) {
            query += " AND s.class_id = ?";
            params.push(Number(classId));
        }

        query += " ORDER BY f.id DESC";

        const fees = db.prepare(query).all(...params);

        return res.json({
            success: true,
            totalFees: fees.length,
            fees
        });

    } catch (error) {
        console.error("Get Fees Error:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to fetch fee records."
        });
    }
};


// Get fee records of one student
const getStudentFees = (req, res) => {
    try {
        const studentId = Number(req.params.studentId);

        if (!Number.isInteger(studentId) || studentId <= 0) {
            return res.status(400).json({
                success: false,
                message: "Invalid student ID."
            });
        }

        const student = db.prepare(`
            SELECT s.id, u.full_name AS student_name,
                   s.admission_number, c.class_name, c.section
            FROM students s
            JOIN users u ON s.user_id = u.id
            JOIN classes c ON s.class_id = c.id
            WHERE s.id = ?
        `).get(studentId);

        if (!student) {
            return res.status(404).json({
                success: false,
                message: "Student not found."
            });
        }

        const fees = db.prepare(`
            SELECT *,
                (amount - paid_amount) AS remaining_amount
            FROM fees
            WHERE student_id = ?
            ORDER BY id DESC
        `).all(studentId);

        const summary = db.prepare(`
            SELECT
                COUNT(*) AS totalRecords,
                COALESCE(SUM(amount), 0) AS totalAmount,
                COALESCE(SUM(paid_amount), 0) AS totalPaid,
                COALESCE(SUM(amount - paid_amount), 0) AS totalDue
            FROM fees
            WHERE student_id = ?
        `).get(studentId);

        return res.json({
            success: true,
            student,
            summary,
            fees
        });

    } catch (error) {
        console.error("Student Fees Error:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to fetch student fees."
        });
    }
};


// Record a fee payment
const recordFeePayment = (req, res) => {
    try {
        const feeId = Number(req.params.id);
        const paymentAmount = Number(req.body.amount);
        const paymentDate = req.body.paymentDate ||
            new Date().toISOString().slice(0, 10);

        if (!Number.isInteger(feeId) || feeId <= 0 ||
            !Number.isFinite(paymentAmount) || paymentAmount <= 0) {
            return res.status(400).json({
                success: false,
                message: "Enter a valid fee ID and payment amount."
            });
        }

        const fee = db.prepare(`
            SELECT * FROM fees WHERE id = ?
        `).get(feeId);

        if (!fee) {
            return res.status(404).json({
                success: false,
                message: "Fee record not found."
            });
        }

        const remaining = Number(fee.amount) - Number(fee.paid_amount);

        if (paymentAmount > remaining) {
            return res.status(400).json({
                success: false,
                message: `Payment exceeds the remaining balance of ${remaining}.`
            });
        }

        const newPaidAmount = Number(fee.paid_amount) + paymentAmount;
        const newStatus = newPaidAmount >= Number(fee.amount)
            ? "paid"
            : "partial";

        const receiptNumber = fee.receipt_number ||
            `GA-FEE-${Date.now()}-${feeId}`;

        db.prepare(`
            UPDATE fees
            SET paid_amount = ?,
                payment_date = ?,
                payment_status = ?,
                receipt_number = ?
            WHERE id = ?
        `).run(
            newPaidAmount,
            paymentDate,
            newStatus,
            receiptNumber,
            feeId
        );

        return res.json({
            success: true,
            message: "Fee payment recorded successfully.",
            feeId,
            paidAmount: newPaidAmount,
            remainingAmount: Number(fee.amount) - newPaidAmount,
            paymentStatus: newStatus,
            receiptNumber
        });

    } catch (error) {
        console.error("Fee Payment Error:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to record fee payment."
        });
    }
};


// Update fee details
const updateFee = (req, res) => {
    try {
        const feeId = Number(req.params.id);
        const { feeType, amount, dueDate } = req.body;

        const fee = db.prepare(`
            SELECT * FROM fees WHERE id = ?
        `).get(feeId);

        if (!fee) {
            return res.status(404).json({
                success: false,
                message: "Fee record not found."
            });
        }

        const newAmount = amount === undefined
            ? Number(fee.amount)
            : Number(amount);

        const newFeeType = feeType === undefined
            ? fee.fee_type
            : feeType;

        const newDueDate = dueDate === undefined
            ? fee.due_date
            : dueDate;

        if (!Number.isFinite(newAmount) ||
            newAmount <= 0 ||
            newAmount < Number(fee.paid_amount) ||
            !String(newFeeType).trim() ||
            !newDueDate) {
            return res.status(400).json({
                success: false,
                message: "Invalid fee details. Amount cannot be less than the amount already paid."
            });
        }

        const newStatus = newAmount === Number(fee.paid_amount)
            ? "paid"
            : Number(fee.paid_amount) > 0
                ? "partial"
                : "pending";

        db.prepare(`
            UPDATE fees
            SET fee_type = ?,
                amount = ?,
                due_date = ?,
                payment_status = ?
            WHERE id = ?
        `).run(
            String(newFeeType).trim(),
            newAmount,
            newDueDate,
            newStatus,
            feeId
        );

        return res.json({
            success: true,
            message: "Fee record updated successfully."
        });

    } catch (error) {
        console.error("Update Fee Error:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to update fee record."
        });
    }
};


// Delete a fee record
const deleteFee = (req, res) => {
    try {
        const feeId = Number(req.params.id);

        const fee = db.prepare(`
            SELECT id FROM fees WHERE id = ?
        `).get(feeId);

        if (!fee) {
            return res.status(404).json({
                success: false,
                message: "Fee record not found."
            });
        }

        db.prepare("DELETE FROM fees WHERE id = ?").run(feeId);

        return res.json({
            success: true,
            message: "Fee record deleted successfully."
        });

    } catch (error) {
        console.error("Delete Fee Error:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to delete fee record."
        });
    }
};


module.exports = {
    addFee,
    getAllFees,
    getStudentFees,
    recordFeePayment,
    updateFee,
    deleteFee
};
