
const express = require("express");
const router = express.Router();

const authMiddleware = require("../middleware/authMiddleware");
const adminMiddleware = require("../middleware/adminMiddleware");

const {
    createPlan,
    getAllPlans,
    updatePlan,
    deletePlan
} = require("../controllers/planController");

// Anyone can view available plans
router.get("/", getAllPlans);

// Only admins can create plans
router.post("/", authMiddleware, adminMiddleware, createPlan);

// Only admins can update plans
router.put("/:planId", authMiddleware, adminMiddleware, updatePlan);

// Only admins can delete plans
router.delete("/:planId", authMiddleware, adminMiddleware, deletePlan);

module.exports = router;
