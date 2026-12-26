
const express = require("express");
const router = express.Router();

const authMiddleware = require("../middleware/authMiddleware");
const adminMiddleware = require("../middleware/adminMiddleware");

const {
  getAllSubscribers,
} = require("../controllers/adminController");

// Only authenticated admins can view subscribers
router.get(
  "/subscribers",
  authMiddleware,
  adminMiddleware,
  getAllSubscribers
);

module.exports = router;
