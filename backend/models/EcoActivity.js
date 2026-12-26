const mongoose = require('mongoose');

const ecoActivitySchema = new mongoose.Schema(
  {
    user_id: { type: String, required: true },
    eco_id: String,
    activity_date: Date,
    activity_type: { type: String, enum: ['E', 'S', 'G'] },
    activity_name: String,
    description: String,
    points: Number,
    activity_code: String,
    esg_score: Number,
    points_earned: Number,
    carbon_reduced_g: Number,
    platform: String,
    is_verified: Boolean,
    cumulative_points: Number,
    grade: String
  },
  { timestamps: true }
);

ecoActivitySchema.index({ user_id: 1, activity_date: -1 });

module.exports = mongoose.model('EcoActivity', ecoActivitySchema);
