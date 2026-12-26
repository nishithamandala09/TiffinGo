
const adminMiddleware = (req, res, next) => {
  if (!req.subscriber) {
    return res.status(401).json({
      message: "Please log in first."
    });
  }

  if (req.subscriber.role !== "admin") {
    return res.status(403).json({
      message: "Access denied. Admin privileges required."
    });
  }

  next();
};

module.exports = adminMiddleware;
