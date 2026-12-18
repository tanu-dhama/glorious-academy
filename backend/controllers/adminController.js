
const db = require("../config/database");
const bcrypt = require("bcryptjs");

// =================================
// CREATE FIRST ADMIN
// =================================

const createAdmin = async (req, res) => {
    try {
        const { name, email, password, setupKey } = req.body;

        if (!name || !email || !password || !setupKey) {
            return res.status(400).json({
                success: false,
                message: "All fields are required."
            });
        }

        if (setupKey !== process.env.ADMIN_SETUP_KEY) {
            return res.status(403).json({
                success: false,
                message: "Invalid setup key."
            });
        }

        const adminExists = db.prepare(`
            SELECT id FROM users WHERE role = 'admin' LIMIT 1
        `).get();

        if (adminExists) {
            return res.status(403).json({
                success: false,
                message: "An admin account already exists."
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
                message: "This email is already registered."
            });
        }

        const hashedPassword = await bcrypt.hash(password, 12);

        const result = db.prepare(`
            INSERT INTO users (full_name, email, password, role)
            VALUES (?, ?, ?, 'admin')
        `).run(name.trim(), normalizedEmail, hashedPassword);

        res.status(201).json({
            success: true,
            message: "Admin account created successfully.",
            adminId: result.lastInsertRowid
        });

    } catch (error) {
        console.error("Admin creation error:", error);

        res.status(500).json({
            success: false,
            message: "Unable to create admin account."
        });
    }
};

module.exports = { createAdmin };
