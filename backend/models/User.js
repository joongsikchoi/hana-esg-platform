const mongoose = require('mongoose');

const userSchema = new mongoose.Schema(
  {
    user_id: { type: String, unique: true, sparse: true },
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, trim: true, lowercase: true },
    password: { type: String, required: true, minlength: 6 },
    grade: { type: String, enum: ['bronze', 'silver', 'gold', 'platinum', 'diamond'], default: 'bronze' },
    age: Number,
    gender: String,
    region: String,
    monthly_income: Number,
    num_cards: Number,
    primary_bank: String,
    join_date: Date,

    // ESG 점수 결과 (AI 모델 결과)
    esg_result: {
      esg_score: Number,
      e_score: Number,
      s_score: Number,
      g_score: Number,
      feedback: String,
      recommended_actions: [String],
      analyzed_at: Date
    }
  },
  { timestamps: true }
);

module.exports = mongoose.model('User', userSchema);
