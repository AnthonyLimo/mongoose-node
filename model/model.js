const mongoose = require("mongoose");

const dataSchema = new mongoose.Schema({
    name: {
        required: true,
        type: String,
        trim: true,
        maxlength: 100
    },
    tickets: {
        required: true,
        type: Number,
        min: 1,
        max: 100
    }
}, {
    timestamps: true
});

// Add indexes for common queries
dataSchema.index({ name: 1 });
dataSchema.index({ createdAt: -1 });

module.exports = mongoose.model("Data", dataSchema);