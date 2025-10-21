const express = require("express");
const Model = require("../model/model");

const router = express.Router();

// Post data to DB

router.post("/post", async (req, res) => {
    // Input validation
    const { name, tickets } = req.body;

    if (!name || typeof name !== 'string' || name.trim().length === 0) {
        return res.status(400).json({
            message: "Name is required and must be a valid string"
        });
    }

    if (!tickets || typeof tickets !== 'number' || tickets < 1 || tickets > 100) {
        return res.status(400).json({
            message: "Tickets must be a number between 1 and 100"
        });
    }

    const data = new Model({
        name: name.trim(),
        tickets
    });

    try {
        const dataToSave = await data.save();
        res.status(201).json(dataToSave);
    } catch (error) {
        res.status(400).json({
            message: error.message
        });
    }
});

// Get all with pagination and optimization

router.get("/getAll", async (req, res) => {
    try {
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 10;
        const skip = (page - 1) * limit;

        // Use lean() for better performance on read-only queries
        const data = await Model.find()
            .lean()
            .skip(skip)
            .limit(limit)
            .sort({ createdAt: -1 });

        const total = await Model.countDocuments();

        res.json({
            data,
            pagination: {
                page,
                limit,
                total,
                pages: Math.ceil(total / limit)
            }
        });
    } catch(error) {
        res.status(500).json({
            message: error.message
        });
    }
});

// Get by ID method

router.get("/getOne/:id", async (req, res) => {
    try {
        // Use lean() for better performance
        const data = await Model.findById(req.params.id).lean();

        if (!data) {
            return res.status(404).json({
                message: "Document not found"
            });
        }

        res.json(data);
    } catch(error) {
        res.status(500).json({
            message: error.message
        });
    }
});

// Update ID method

router.patch("/update/:id", async (req, res) => {
    try {
        const id = req.params.id;
        const updatedData = req.body;

        // Validate update data
        if (updatedData.name && typeof updatedData.name !== 'string') {
            return res.status(400).json({
                message: "Name must be a valid string"
            });
        }

        if (updatedData.tickets && (typeof updatedData.tickets !== 'number' || updatedData.tickets < 1 || updatedData.tickets > 100)) {
            return res.status(400).json({
                message: "Tickets must be a number between 1 and 100"
            });
        }

        const options = { new: true, runValidators: true };

        const result = await Model.findByIdAndUpdate(
            id,
            updatedData,
            options
        );

        if (!result) {
            return res.status(404).json({
                message: "Document not found"
            });
        }

        res.json(result);
    } catch(error) {
        res.status(400).json({
            message: error.message
        });
    }
});

// Delete by ID

router.delete("/delete/:id", async (req, res) => {
    try {
        const id = req.params.id;
        const data = await Model.findByIdAndDelete(id);

        if (!data) {
            return res.status(404).json({
                message: "Document not found"
            });
        }

        res.json({
            message: `Document with name "${data.name}" has been deleted`,
            deletedDocument: data
        });
    } catch(error) {
        res.status(400).json({
            message: error.message
        });
    }
});



module.exports = router;