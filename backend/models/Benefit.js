const mongoose = require('mongoose');

// 등급별 하나금융 혜택 데이터
const benefitSchema = new mongoose.Schema(
  {
    grade: {
      type: String,
      required: true,
      enum: ['bronze', 'silver', 'gold', 'platinum', 'diamond']
    },
    provider: {
      type: String,
      required: true,
      enum: ['하나은행', '하나카드', '하나증권']
    },
    benefit_name: { type: String, required: true },
    description: String,
    discount_rate: Number,    // 할인율 (%)
    cashback_rate: Number,    // 캐시백율 (%)
    bonus_points: Number,     // 추가 포인트
    conditions: String        // 이용 조건
  },
  { timestamps: true }
);

benefitSchema.index({ grade: 1, provider: 1 });

module.exports = mongoose.model('Benefit', benefitSchema);
