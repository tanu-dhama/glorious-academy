const db = require("./config/database");

console.log("\n========== DATABASE TABLES ==========");

const tables = db.prepare(
    "SELECT name FROM sqlite_master WHERE type = 'table'"
).all();

console.log(tables);

console.log("\n========== EXAMS TABLE ==========");

console.log(
    db.prepare("PRAGMA table_info(exams)").all()
);

console.log("\n========== RESULTS TABLE ==========");

console.log(
    db.prepare("PRAGMA table_info(results)").all()
);

db.close();