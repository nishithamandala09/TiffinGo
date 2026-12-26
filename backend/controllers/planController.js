
const mongoose = require("mongoose");
const Plan = require("../models/Plan");
const Subscription = require("../models/Subscription");

// Validate MongoDB ID
const isValidId = (id) => {
    return mongoose.Types.ObjectId.isValid(id);
};

// Validate plan fields
const validatePlanData = (data) => {
    const { name, description, price, duration, mealsPerDay } = data;

    if (
        typeof name !== "string" ||
        !name.trim() ||
        typeof description !== "string" ||
        !description.trim() ||
        price === undefined ||
        duration === undefined ||
        mealsPerDay === undefined
    ) {
        return "All plan fields are required";
    }

    if (
        typeof price !== "number" ||
        !Number.isFinite(price) ||
        price < 0
    ) {
        return "Price must be a valid non-negative number";
    }

    if (
        !Number.isInteger(duration) ||
        duration < 1
    ) {
        return "Duration must be a positive whole number";
    }

    if (
        !Number.isInteger(mealsPerDay) ||
        mealsPerDay < 1
    ) {
        return "Meals per day must be a positive whole number";
    }

    return null;
};


// CREATE PLAN
const createPlan = async (req, res) => {
    try {
        const validationError = validatePlanData(req.body);

        if (validationError) {
            return res.status(400).json({
                message: validationError
            });
        }

        const { name, description, price, duration, mealsPerDay } = req.body;

        const plan = await Plan.create({
            name: name.trim(),
            description: description.trim(),
            price,
            duration,
            mealsPerDay
        });

        return res.status(201).json({
            message: "Plan created successfully",
            plan
        });

    } catch (error) {
        return res.status(500).json({
            message: "Server error",
            error: error.message
        });
    }
};


// GET ALL PLANS
const getAllPlans = async (req, res) => {
    try {
        const plans = await Plan.find().sort({ createdAt: -1 });

        return res.status(200).json({
            count: plans.length,
            plans
        });

    } catch (error) {
        return res.status(500).json({
            message: "Server error",
            error: error.message
        });
    }
};


// UPDATE PLAN
const updatePlan = async (req, res) => {
    try {
        const { planId } = req.params;

        if (!isValidId(planId)) {
            return res.status(400).json({
                message: "Invalid plan ID"
            });
        }

        const allowedFields = [
            "name",
            "description",
            "price",
            "duration",
            "mealsPerDay",
            "isActive"
        ];

        const updates = {};

        for (const field of allowedFields) {
            if (req.body[field] !== undefined) {
                updates[field] = req.body[field];
            }
        }

        if (Object.keys(updates).length === 0) {
            return res.status(400).json({
                message: "Provide at least one valid field to update"
            });
        }

        if (
            updates.name !== undefined &&
            (typeof updates.name !== "string" || !updates.name.trim())
        ) {
            return res.status(400).json({
                message: "Plan name cannot be empty"
            });
        }

        if (
            updates.description !== undefined &&
            (typeof updates.description !== "string" || !updates.description.trim())
        ) {
            return res.status(400).json({
                message: "Plan description cannot be empty"
            });
        }

        if (
            updates.price !== undefined &&
            (typeof updates.price !== "number" ||
                !Number.isFinite(updates.price) ||
                updates.price < 0)
        ) {
            return res.status(400).json({
                message: "Price must be a valid non-negative number"
            });
        }

        if (
            updates.duration !== undefined &&
            (!Number.isInteger(updates.duration) || updates.duration < 1)
        ) {
            return res.status(400).json({
                message: "Duration must be a positive whole number"
            });
        }

        if (
            updates.mealsPerDay !== undefined &&
            (!Number.isInteger(updates.mealsPerDay) || updates.mealsPerDay < 1)
        ) {
            return res.status(400).json({
                message: "Meals per day must be a positive whole number"
            });
        }

        if (
            updates.isActive !== undefined &&
            typeof updates.isActive !== "boolean"
        ) {
            return res.status(400).json({
                message: "isActive must be true or false"
            });
        }

        if (updates.name !== undefined) {
            updates.name = updates.name.trim();
        }

        if (updates.description !== undefined) {
            updates.description = updates.description.trim();
        }

        const plan = await Plan.findByIdAndUpdate(
            planId,
            { $set: updates },
            { new: true, runValidators: true }
        );

        if (!plan) {
            return res.status(404).json({
                message: "Plan not found"
            });
        }

        return res.status(200).json({
            message: "Plan updated successfully",
            plan
        });

    } catch (error) {
        return res.status(500).json({
            message: "Server error",
            error: error.message
        });
    }
};


// DELETE PLAN
const deletePlan = async (req, res) => {
    try {
        const { planId } = req.params;

        if (!isValidId(planId)) {
            return res.status(400).json({
                message: "Invalid plan ID"
            });
        }

        const plan = await Plan.findById(planId);

        if (!plan) {
            return res.status(404).json({
                message: "Plan not found"
            });
        }

        const existingSubscription = await Subscription.findOne({
            plan: planId
        });

        if (existingSubscription) {
            return res.status(409).json({
                message: "Cannot delete this plan because subscriptions are using it"
            });
        }

        await Plan.findByIdAndDelete(planId);

        return res.status(200).json({
            message: "Plan deleted successfully"
        });

    } catch (error) {
        return res.status(500).json({
            message: "Server error",
            error: error.message
        });
    }
};


module.exports = {
    createPlan,
    getAllPlans,
    updatePlan,
    deletePlan
};
