
require("dotenv").config();

const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const Subscriber = require("../models/Subscriber");

const createAdmin = async () => {
    try {
        if (!process.env.MONGO_URI || !process.env.JWT_SECRET) {
            throw new Error("Required environment variables are missing.");
        }

        const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
        const password = process.env.ADMIN_PASSWORD;

        if (!email || !password || password.length < 8) {
            throw new Error(
                "Set ADMIN_EMAIL and an ADMIN_PASSWORD of at least 8 characters."
            );
        }

        await mongoose.connect(process.env.MONGO_URI);

        const existingAdmin = await Subscriber.findOne({ role: "admin" });

        if (existingAdmin) {
            console.log("An admin account already exists.");
            return;
        }

        const existingUser = await Subscriber.findOne({ email });

        if (existingUser) {
            existingUser.role = "admin";
            await existingUser.save();
            console.log("Existing account successfully promoted to admin.");
            return;
        }

        const hashedPassword = await bcrypt.hash(password, 12);

        await Subscriber.create({
            name: "TiffinGo Admin",
            email,
            password: hashedPassword,
            role: "admin"
        });

        console.log("Admin account created successfully.");

    } catch (error) {
        console.error("Admin setup failed:", error.message);
        process.exitCode = 1;
    } finally {
        await mongoose.disconnect();
    }
};

createAdmin();
