
const express = require("express");
const router = express.Router();

const { createAdmin } = require("../controllers/adminController");

// First Admin Account Setup
router.post("/create", createAdmin);

module.exports = router;
