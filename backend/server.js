
const express = require("express");
const cors = require("cors");
require("dotenv").config();

// Database connection
const connectDB = require("./config/db");

// Import routes
const authRoutes = require("./routes/authRoutes");
const subscriptionRoutes = require("./routes/subscriptionRoutes");
const planRoutes = require("./routes/planRoutes");
const adminRoutes = require("./routes/adminRoutes");

// Authentication middleware
const authMiddleware = require("./middleware/authMiddleware");

const app = express();

// ========================================
// GLOBAL MIDDLEWARE
// ========================================

app.use(cors());
app.use(express.json());

// ========================================
// MAIN ROUTE
// ========================================

app.get("/", (req, res) => {
  res.send("TiffinGo Backend is running successfully!");
});

// ========================================
// API ROUTES
// ========================================

app.use("/api/auth", authRoutes);

app.use("/api/subscriptions", subscriptionRoutes);

app.use("/api/plans", planRoutes);

// ADMIN ROUTES
app.use("/api/admin", adminRoutes);

// ========================================
// PROTECTED ROUTE WITH USER ROLE
// ========================================

app.get(
  "/api/auth/protected",
  authMiddleware,
  (req, res) => {
    res.status(200).json({
      message: "Authentication successful!",

      subscriber: {
        id: req.subscriber._id,
        name: req.subscriber.name,
        email: req.subscriber.email,
        role: req.subscriber.role || "subscriber",
      },
    });
  }
);

// ========================================
// GET CURRENT USER DETAILS
// ========================================

app.get(
  "/api/auth/me",
  authMiddleware,
  (req, res) => {
    res.status(200).json({
      message: "User details fetched successfully",

      subscriber: {
        id: req.subscriber._id,
        name: req.subscriber.name,
        email: req.subscriber.email,
        role: req.subscriber.role || "subscriber",
      },
    });
  }
);

// ========================================
// UNKNOWN ROUTE HANDLER
// ========================================

app.use((req, res) => {
  res.status(404).json({
    message: `Route not found: ${req.method} ${req.originalUrl}`,
  });
});

// ========================================
// START SERVER
// ========================================

const startServer = async () => {
  try {
    await connectDB();

    const PORT = process.env.PORT || 5000;

    app.listen(PORT, () => {
      console.log(
        `TiffinGo server running on port ${PORT}`
      );
    });

  } catch (error) {
    console.error(
      "Failed to start server:",
      error.message
    );

    process.exit(1);
  }
};

startServer();
