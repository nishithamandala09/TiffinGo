
const Subscription = require("../models/Subscription");
const Plan = require("../models/Plan");

// ======================================
// COUNT OVERLAPPING CALENDAR DAYS
// ======================================

const getOverlappingDays = (startA, endA, startB, endB) => {
    const start = Math.max(
        new Date(startA).getTime(),
        new Date(startB).getTime()
    );

    const end = Math.min(
        new Date(endA).getTime(),
        new Date(endB).getTime()
    );

    if (start > end) return 0;

    return Math.floor(
        (end - start) / (1000 * 60 * 60 * 24)
    ) + 1;
};


// ======================================
// CREATE SUBSCRIPTION
// ======================================

const createSubscription = async (req, res) => {
    try {
        const { planId } = req.body;

        if (!planId) {
            return res.status(400).json({
                message: "Plan ID is required"
            });
        }

        const plan = await Plan.findById(planId);

        if (!plan || !plan.isActive) {
            return res.status(404).json({
                message: "Plan not found or inactive"
            });
        }

        // Prevent another active or paused subscription
        const existingSubscription = await Subscription.findOne({
            subscriber: req.subscriberId,
            status: { $in: ["active", "paused"] }
        });

        if (existingSubscription) {
            return res.status(409).json({
                message:
                    "You already have an active or paused subscription. Complete or cancel it before choosing another plan."
            });
        }

        const subscription = await Subscription.create({
            subscriber: req.subscriberId,
            plan: planId
        });

        return res.status(201).json({
            message: "Subscription created successfully",
            subscription
        });

    } catch (error) {
        console.error("Create subscription error:", error);

        return res.status(500).json({
            message: "Server error",
            error: error.message
        });
    }
};


// ======================================
// PAUSE SUBSCRIPTION
// ======================================

const pauseSubscription = async (req, res) => {
    try {
        const { subscriptionId } = req.params;
        const { days } = req.body;

        // Validate pause duration
        if (
            !Number.isInteger(days) ||
            days < 1 ||
            days > 31
        ) {
            return res.status(400).json({
                message: "Please provide a valid number of pause days"
            });
        }

        const subscription =
            await Subscription.findById(subscriptionId);

        if (!subscription) {
            return res.status(404).json({
                message: "Subscription not found"
            });
        }

        // Verify ownership
        if (
            subscription.subscriber.toString() !==
            req.subscriberId.toString()
        ) {
            return res.status(403).json({
                message: "You can pause only your own subscription"
            });
        }

        // Only active subscriptions can be paused
        if (subscription.status !== "active") {
            return res.status(400).json({
                message: "Only active subscriptions can be paused"
            });
        }

        // Calculate pause dates in UTC
        const startDate = new Date();
        startDate.setUTCHours(0, 0, 0, 0);

        const endDate = new Date(startDate);

        endDate.setUTCDate(
            endDate.getUTCDate() + days - 1
        );

        // Prevent an identical pause period
        const duplicatePause = subscription.pauseHistory.some(
            (pause) => {
                const existingStart = new Date(
                    pause.startDate
                );

                const existingEnd = new Date(
                    pause.endDate
                );

                return (
                    existingStart.getTime() ===
                        startDate.getTime() &&
                    existingEnd.getTime() ===
                        endDate.getTime()
                );
            }
        );

        if (duplicatePause) {
            return res.status(409).json({
                message: "This pause period already exists."
            });
        }

        // Retrieve all subscriptions of this subscriber
        const allSubscriptions = await Subscription.find({
            subscriber: req.subscriberId
        });

        // Check pause usage for each calendar month
        let monthStart = new Date(
            Date.UTC(
                startDate.getUTCFullYear(),
                startDate.getUTCMonth(),
                1
            )
        );

        while (monthStart <= endDate) {
            const monthEnd = new Date(
                Date.UTC(
                    monthStart.getUTCFullYear(),
                    monthStart.getUTCMonth() + 1,
                    0
                )
            );

            let usedDays = 0;

            // Count previous pause days across all subscriptions
            for (const sub of allSubscriptions) {
                for (const pause of sub.pauseHistory || []) {
                    usedDays += getOverlappingDays(
                        pause.startDate,
                        pause.endDate,
                        monthStart,
                        monthEnd
                    );
                }
            }

            // Count requested pause days in this month
            const requestedDays = getOverlappingDays(
                startDate,
                endDate,
                monthStart,
                monthEnd
            );

            if (usedDays + requestedDays > 5) {
                return res.status(400).json({
                    message:
                        "Maximum 5 pause days allowed per subscriber per calendar month",
                    usedDays,
                    requestedDays,
                    remainingDays: Math.max(
                        0,
                        5 - usedDays
                    )
                });
            }

            // Move to the next month
            monthStart = new Date(
                Date.UTC(
                    monthStart.getUTCFullYear(),
                    monthStart.getUTCMonth() + 1,
                    1
                )
            );
        }

        // Save pause history
        subscription.pauseHistory.push({
            startDate,
            endDate,
            days
        });

        subscription.status = "paused";

        await subscription.save();

        return res.status(200).json({
            message: "Subscription paused successfully",
            subscription
        });

    } catch (error) {
        console.error("Pause subscription error:", error);

        return res.status(500).json({
            message: "Server error",
            error: error.message
        });
    }
};


// ======================================
// GET MY SUBSCRIPTIONS
// ======================================

const getMySubscriptions = async (req, res) => {
    try {
        const subscriptions = await Subscription.find({
            subscriber: req.subscriberId
        })
            .populate("plan")
            .sort({ createdAt: -1 });

        return res.status(200).json({
            message: "Your subscriptions retrieved successfully",
            count: subscriptions.length,
            subscriptions
        });

    } catch (error) {
        console.error("Get my subscriptions error:", error);

        return res.status(500).json({
            message: "Server error",
            error: error.message
        });
    }
};


// ======================================
// RESUME SUBSCRIPTION
// ======================================

const resumeSubscription = async (req, res) => {
    try {
        const { subscriptionId } = req.params;

        const subscription =
            await Subscription.findById(subscriptionId);

        if (!subscription) {
            return res.status(404).json({
                message: "Subscription not found"
            });
        }

        // Verify ownership
        if (
            subscription.subscriber.toString() !==
            req.subscriberId.toString()
        ) {
            return res.status(403).json({
                message: "You can resume only your own subscription"
            });
        }

        // Only paused subscriptions can be resumed
        if (subscription.status !== "paused") {
            return res.status(400).json({
                message: "Only paused subscriptions can be resumed"
            });
        }

        // Prevent another active or paused subscription
        const existingSubscription =
            await Subscription.findOne({
                subscriber: req.subscriberId,
                status: {
                    $in: ["active", "paused"]
                },
                _id: {
                    $ne: subscriptionId
                }
            });

        if (existingSubscription) {
            return res.status(409).json({
                message:
                    "You already have another active or paused subscription. Complete or cancel it before resuming this subscription."
            });
        }

        subscription.status = "active";

        await subscription.save();

        return res.status(200).json({
            message: "Subscription resumed successfully",
            subscription
        });

    } catch (error) {
        console.error("Resume subscription error:", error);

        return res.status(500).json({
            message: "Server error",
            error: error.message
        });
    }
};


// ======================================
// EXPORT FUNCTIONS
// ======================================

module.exports = {
    createSubscription,
    pauseSubscription,
    getMySubscriptions,
    resumeSubscription
};
