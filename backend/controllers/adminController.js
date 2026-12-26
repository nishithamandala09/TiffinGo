
const Subscriber = require("../models/Subscriber");
const Subscription = require("../models/Subscription");

// ======================================
// GET ALL SUBSCRIBERS (ADMIN ONLY)
// ======================================

const getAllSubscribers = async (req, res) => {
  try {
    // Fetch subscribers, including older records
    // where the role field does not exist.
    const subscribers = await Subscriber.find({
      $or: [
        { role: "subscriber" },
        { role: { $exists: false } }
      ]
    })
      .select("-password")
      .sort({ createdAt: -1 })
      .lean();

    // Get subscriber IDs
    const subscriberIds = subscribers.map(
      (subscriber) => subscriber._id
    );

    // Fetch subscriptions belonging to these subscribers
    const subscriptions = await Subscription.find({
      subscriber: { $in: subscriberIds }
    })
      .populate("plan", "name price duration mealsPerDay")
      .sort({ createdAt: -1 })
      .lean();

    // Group subscriptions by subscriber ID
    const subscriptionMap = new Map();

    subscriptions.forEach((subscription) => {
      const subscriberId = subscription.subscriber.toString();

      if (!subscriptionMap.has(subscriberId)) {
        subscriptionMap.set(subscriberId, []);
      }

      subscriptionMap.get(subscriberId).push({
        _id: subscription._id,
        status: subscription.status,
        plan: subscription.plan,
        createdAt: subscription.createdAt,
        pauseHistory: subscription.pauseHistory
      });
    });

    // Attach subscriptions to each subscriber
    const subscribersWithSubscriptions = subscribers.map(
      (subscriber) => ({
        _id: subscriber._id,
        name: subscriber.name,
        email: subscriber.email,
        role: subscriber.role || "subscriber",
        createdAt: subscriber.createdAt,
        subscriptions:
          subscriptionMap.get(subscriber._id.toString()) || []
      })
    );

    return res.status(200).json({
      message: "Subscribers retrieved successfully",
      count: subscribersWithSubscriptions.length,
      subscribers: subscribersWithSubscriptions
    });

  } catch (error) {
    console.error("Get all subscribers error:", error);

    return res.status(500).json({
      message: "Could not retrieve subscribers",
      error: error.message
    });
  }
};

// Export controller
module.exports = {
  getAllSubscribers
};
