
const express = require("express");

const router = express.Router();

const authMiddleware = require("../middleware/authMiddleware");

const {
    createSubscription,
    pauseSubscription,
    getMySubscriptions,
    resumeSubscription
} = require("../controllers/subscriptionController");

// Create subscription
router.post(
    "/",
    authMiddleware,
    createSubscription
);

// Pause own subscription
router.patch(
    "/:subscriptionId/pause",
    authMiddleware,
    pauseSubscription
);

// Get my subscriptions
router.get(
    "/my",
    authMiddleware,
    getMySubscriptions
);
// Resume own paused subscription
router.patch(
    "/:subscriptionId/resume",
    authMiddleware,
    resumeSubscription
);
module.exports = router;
