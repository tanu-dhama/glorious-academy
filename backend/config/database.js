
const Database = require("better-sqlite3");
const path = require("path");

// Database file location
const dbPath = path.join(__dirname, "..", "glorious-academy.db");

// Create or connect database
const db = new Database(dbPath);

// Enable foreign key relationships
db.pragma("foreign_keys = ON");

// Enable WAL mode for better database performance
db.pragma("journal_mode = WAL");

console.log("Glorious Academy SQLite database connected!");

module.exports = db;
