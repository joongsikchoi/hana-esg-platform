const mongoose = require('mongoose');

const bonusRuleSchema = new mongoose.Schema(
  {
    rule_id: { type: String, required: true, unique: true },
    rule_type: String,
    condition: String,
    base_points: Number,
    description: String,
    max_per_txn: Number,
    max_per_month: Number
  },
  { timestamps: true }
);

module.exports = mongoose.model('BonusRule', bonusRuleSchema);
