
const jwt = require("jsonwebtoken");
const db = require("../config/database");

// =================================
// VERIFY LOGIN TOKEN
// =================================

const authenticateToken = (req, res, next) => {
    try {
        const authHeader = req.headers.authorization;

        if (!authHeader || !authHeader.startsWith("Bearer ")) {
            return res.status(401).json({
                success: false,
                message: "Authentication required. Please login."
            });
        }

        const token = authHeader.split(" ")[1];

        const decoded = jwt.verify(
            token,
            process.env.JWT_SECRET
        );

        const user = db.prepare(`
            SELECT id, full_name, email, role, is_active
            FROM users
            WHERE id = ?
        `).get(decoded.id);

        if (!user || !user.is_active || user.role !== decoded.role) {
            return res.status(401).json({
                success: false,
                message: "Invalid or inactive account."
            });
        }

        req.user = {
            id: user.id,
            name: user.full_name,
            email: user.email,
            role: user.role
        };

        next();

    } catch (error) {
        return res.status(401).json({
            success: false,
            message: "Invalid or expired login token."
        });
    }
};


// =================================
// CHECK USER ROLE
// =================================

const authorizeRoles = (...allowedRoles) => {
    return (req, res, next) => {

        if (!req.user || !allowedRoles.includes(req.user.role)) {
            return res.status(403).json({
                success: false,
                message: "You do not have permission to access this resource."
            });
        }

        next();
    };
};

module.exports = {
    authenticateToken,
    authorizeRoles
};
