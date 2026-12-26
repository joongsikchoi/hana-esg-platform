const mongoose = require('mongoose');

// ML 모델에 전달할 통합 피처 (카드+공공+전력 데이터 합산)
const esgFeaturesSchema = new mongoose.Schema(
  {
    user_id: { type: String, required: true },
    grade: String,

    // 카드 소비 피처
    esg_spend_ratio: Number,
    public_transit_amount: Number,
    ev_charging_amount: Number,
    eco_store_amount: Number,
    luxury_spend_ratio: Number,
    gambling_spend_ratio: Number,
    installment_ratio: Number,
    cancel_ratio: Number,
    merchant_diversity: Number,
    avg_monthly_spend: Number,
    avg_monthly_income: Number,
    income_stability: Number,
    saving_rate: Number,
    donate_count_12m: Number,
    delayed_payment_count: Number,
    overdraft_count: Number,
    transfer_regularity: Number,
    peer_txn_ratio: Number,

    // 공공 마이데이터 피처
    volunteer_hours_12m: Number,
    volunteer_sessions_12m: Number,
    eco_activity_count_12m: Number,
    eco_points_total: Number,
    carbon_reduced_g_12m: Number,
    eco_verified_ratio: Number,
    social_cert_count: Number,
    blood_donation_count: Number,
    public_esg_score: Number,

    // 전력 피처
    avg_monthly_kwh: Number,
    total_carbon_kg_12m: Number,
    avg_mom_saving_rate: Number,
    peak_avoidance_rate: Number,
    avg_renewable_ratio: Number,
    total_e_score_12m: Number,

    recorded_at: { type: Date, default: Date.now }
  },
  { timestamps: true }
);

esgFeaturesSchema.index({ user_id: 1 });

module.exports = mongoose.model('EsgFeatures', esgFeaturesSchema);
