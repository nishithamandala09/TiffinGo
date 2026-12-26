
const Subscriber = require("../models/Subscriber");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

// ========================================
// REGISTER NEW SUBSCRIBER
// ========================================
const registerSubscriber = async (req, res) => {
    try {
        const { name, email, password } = req.body;

        if (!name || !email || !password) {
            return res.status(400).json({
                message: "Please provide name, email and password"
            });
        }

        if (typeof password !== "string" || password.length < 8) {
            return res.status(400).json({
                message: "Password must contain at least 8 characters"
            });
        }

        const normalizedEmail = email.trim().toLowerCase();

        const existingSubscriber = await Subscriber.findOne({
            email: normalizedEmail
        });

        if (existingSubscriber) {
            return res.status(409).json({
                message: "Email already registered"
            });
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        // Public registration always creates a subscriber.
        const subscriber = await Subscriber.create({
            name: name.trim(),
            email: normalizedEmail,
            password: hashedPassword,
            role: "subscriber"
        });

        return res.status(201).json({
            message: "Subscriber registered successfully",
            subscriber: {
                id: subscriber._id,
                name: subscriber.name,
                email: subscriber.email,
                role: subscriber.role
            }
        });

    } catch (error) {
        console.error("Registration error:", error.message);

        return res.status(500).json({
            message: "Registration failed"
        });
    }
};


// ========================================
// LOGIN SUBSCRIBER OR ADMIN
// ========================================
const loginSubscriber = async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({
                message: "Please provide email and password"
            });
        }

        const subscriber = await Subscriber.findOne({
            email: email.trim().toLowerCase()
        });

        if (!subscriber) {
            return res.status(401).json({
                message: "Invalid email or password"
            });
        }

        const isPasswordCorrect = await bcrypt.compare(
            password,
            subscriber.password
        );

        if (!isPasswordCorrect) {
            return res.status(401).json({
                message: "Invalid email or password"
            });
        }

        // Ensure JWT secret is configured.
        if (!process.env.JWT_SECRET) {
            throw new Error("JWT_SECRET is not configured");
        }

        const token = jwt.sign(
            {
                id: subscriber._id
            },
            process.env.JWT_SECRET,
            {
                expiresIn: process.env.JWT_EXPIRES_IN || "1d"
            }
        );

        // Read the role from the MongoDB document.
        const userRole = subscriber.get("role") || "subscriber";

        return res.status(200).json({
            message: "Login successful",
            token: token,

            subscriber: {
                id: subscriber._id,
                name: subscriber.name,
                email: subscriber.email,
                role: userRole
            }
        });

    } catch (error) {
        console.error("Login error:", error.message);

        return res.status(500).json({
            message: "Login failed"
        });
    }
};


// ========================================
// EXPORT CONTROLLERS
// ========================================
module.exports = {
    registerSubscriber,
    loginSubscriber
};
