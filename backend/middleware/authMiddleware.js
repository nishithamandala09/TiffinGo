
const jwt = require("jsonwebtoken");
const Subscriber = require("../models/Subscriber");

const authMiddleware = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({
        message: "Access denied. Please log in."
      });
    }

    const token = authHeader.split(" ")[1];

    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    const subscriber = await Subscriber.findById(decoded.id).select("-password");

    if (!subscriber) {
      return res.status(401).json({
        message: "Account not found. Please log in again."
      });
    }

    req.subscriber = subscriber;
    req.subscriberId = subscriber._id;

    next();

  } catch (error) {
    if (error.name === "JsonWebTokenError" ||
        error.name === "TokenExpiredError") {
      return res.status(401).json({
        message: "Invalid or expired token."
      });
    }

    console.error("Authentication error:", error);

    return res.status(500).json({
      message: "Authentication failed."
    });
  }
};

module.exports = authMiddleware;
