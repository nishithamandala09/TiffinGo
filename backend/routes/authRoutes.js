
const express = require("express");
const router = express.Router();

const {
    registerSubscriber,
    loginSubscriber
} = require("../controllers/authController");

const authMiddleware = require("../middleware/authMiddleware");

// Register
router.post("/register", registerSubscriber);

// Login
router.post("/login", loginSubscriber);

// Get logged-in user's details and role
router.get("/me", authMiddleware, (req, res) => {
    return res.status(200).json({
        message: "User details fetched successfully",
        subscriber: {
            id: req.subscriber._id,
            name: req.subscriber.name,
            email: req.subscriber.email,
            role: req.subscriber.role || "subscriber"
        }
    });
});

module.exports = router;
