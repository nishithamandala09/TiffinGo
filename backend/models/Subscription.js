const mongoose = require("mongoose");

const subscriptionSchema = new mongoose.Schema(
    {
        subscriber: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Subscriber",
            required: true
        },

        plan: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Plan",
            required: true
        },

        status: {
            type: String,
            enum: ["active", "paused", "cancelled", "completed"],
            default: "active"
        },

        pauseHistory: [
            {
                startDate: {
                    type: Date,
                    required: true
                },

                endDate: {
                    type: Date,
                    required: true
                },

                days: {
                    type: Number,
                    required: true,
                    min: 1
                }
            }
        ]
    },
    {
        timestamps: true
    }
);

const Subscription = mongoose.model(
    "Subscription",
    subscriptionSchema
);

module.exports = Subscription;