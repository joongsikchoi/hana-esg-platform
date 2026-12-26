const path = require('path');
const fs = require('fs');
const { parse } = require('csv-parse/sync');
const mongoose = require('mongoose');
require('dotenv').config({ path: path.join(__dirname, '../.env') });

const EsgFeatures = require('../models/EsgFeatures');
const EcoActivity = require('../models/EcoActivity');
const BonusRule = require('../models/BonusRule');
const Benefit = require('../models/Benefit');

// 가상 데이터 CSV 폴더. 저장소에는 넣지 않았으며, 없으면 혜택 데이터만 저장한다.
const CSV_BASE = process.env.CSV_BASE;

function readCsv(filePath) {
  const content = fs.readFileSync(filePath, 'utf-8').replace(/^\uFEFF/, ''); // BOM 제거
  return parse(content, { columns: true, skip_empty_lines: true });
}

function toNum(val) {
  if (val === '' || val === null || val === undefined) return undefined;
  const n = Number(val);
  return isNaN(n) ? undefined : n;
}

function toBool(val) {
  if (typeof val === 'boolean') return val;
  return val === 'True' || val === 'true' || val === '1';
}

async function seedEsgFeatures() {
  const rows = readCsv(path.join(CSV_BASE, '카드내역, 계좌이체 데이터/features_for_ml.csv'));
  const publicRows = readCsv(path.join(CSV_BASE, '공공 마이데이터/public_features_for_ml.csv'));
  const kepcoRows = readCsv(path.join(CSV_BASE, '한국전력, 행안부 db/kepco_e_score_features.csv'));

  // user_id 기준으로 합산
  const publicMap = {};
  publicRows.forEach(r => { publicMap[r.user_id] = r; });
  const kepcoMap = {};
  kepcoRows.forEach(r => { kepcoMap[r.user_id] = r; });

  const docs = rows.map(r => {
    const pub = publicMap[r.user_id] || {};
    const kep = kepcoMap[r.user_id] || {};
    return {
      user_id: r.user_id,
      grade: r.grade,
      esg_spend_ratio: toNum(r.esg_spend_ratio),
      public_transit_amount: toNum(r.public_transit_amount),
      ev_charging_amount: toNum(r.ev_charging_amount),
      eco_store_amount: toNum(r.eco_store_amount),
      luxury_spend_ratio: toNum(r.luxury_spend_ratio),
      gambling_spend_ratio: toNum(r.gambling_spend_ratio),
      installment_ratio: toNum(r.installment_ratio),
      cancel_ratio: toNum(r.cancel_ratio),
      merchant_diversity: toNum(r.merchant_diversity),
      avg_monthly_spend: toNum(r.avg_monthly_spend),
      avg_monthly_income: toNum(r.avg_monthly_income),
      income_stability: toNum(r.income_stability),
      saving_rate: toNum(r.saving_rate),
      donate_count_12m: toNum(r.donate_count_12m),
      delayed_payment_count: toNum(r.delayed_payment_count),
      overdraft_count: toNum(r.overdraft_count),
      transfer_regularity: toNum(r.transfer_regularity),
      peer_txn_ratio: toNum(r.peer_txn_ratio),
      volunteer_hours_12m: toNum(pub.volunteer_hours_12m),
      volunteer_sessions_12m: toNum(pub.volunteer_sessions_12m),
      eco_activity_count_12m: toNum(pub.eco_activity_count_12m),
      eco_points_total: toNum(pub.eco_points_total),
      carbon_reduced_g_12m: toNum(pub.carbon_reduced_g_12m),
      eco_verified_ratio: toNum(pub.eco_verified_ratio),
      social_cert_count: toNum(pub.social_cert_count),
      blood_donation_count: toNum(pub.blood_donation_count),
      public_esg_score: toNum(pub.public_esg_score),
      avg_monthly_kwh: toNum(kep.avg_monthly_kwh),
      total_carbon_kg_12m: toNum(kep.total_carbon_kg_12m),
      avg_mom_saving_rate: toNum(kep.avg_mom_saving_rate),
      peak_avoidance_rate: toNum(kep.peak_avoidance_rate),
      avg_renewable_ratio: toNum(kep.avg_renewable_ratio),
      total_e_score_12m: toNum(kep.total_e_score_12m)
    };
  });

  await EsgFeatures.deleteMany({});
  await EsgFeatures.insertMany(docs);
  console.log(`✅ EsgFeatures: ${docs.length}건 저장`);
}

async function seedEcoActivities() {
  const rows = readCsv(path.join(CSV_BASE, '공공 마이데이터/eco_activities.csv'));
  const docs = rows.map(r => ({
    user_id: r.user_id,
    eco_id: r.eco_id,
    activity_date: r.activity_date ? new Date(r.activity_date) : undefined,
    activity_name: r.activity_name,
    activity_code: r.activity_code,
    esg_score: toNum(r.esg_score),
    points_earned: toNum(r.points_earned),
    carbon_reduced_g: toNum(r.carbon_reduced_g),
    platform: r.platform,
    is_verified: toBool(r.is_verified),
    cumulative_points: toNum(r.cumulative_points),
    grade: r.grade
  }));

  await EcoActivity.deleteMany({});
  await EcoActivity.insertMany(docs);
  console.log(`✅ EcoActivity: ${docs.length}건 저장`);
}

async function seedBonusRules() {
  const rows = readCsv(path.join(CSV_BASE, 'esg기업 db/bonus_rules.csv'));
  const docs = rows.map(r => ({
    rule_id: r.rule_id,
    rule_type: r.rule_type,
    condition: r.condition,
    base_points: toNum(r.base_points),
    description: r.description,
    max_per_txn: toNum(r.max_per_txn),
    max_per_month: toNum(r.max_per_month)
  }));

  await BonusRule.deleteMany({});
  await BonusRule.insertMany(docs);
  console.log(`✅ BonusRule: ${docs.length}건 저장`);
}

async function seedBenefits() {
  // 하드코딩된 등급별 하나금융 혜택 (실제 데이터로 교체 가능)
  const benefits = [
    // 하나은행
    { grade: 'bronze',   provider: '하나은행', benefit_name: '이체 수수료 면제', description: '타행 이체 수수료 월 3회 면제', conditions: '하나은행 입출금 계좌 보유' },
    { grade: 'silver',   provider: '하나은행', benefit_name: '이체 수수료 면제', description: '타행 이체 수수료 월 5회 면제', conditions: '하나은행 입출금 계좌 보유' },
    { grade: 'gold',     provider: '하나은행', benefit_name: '환율 우대', description: '외화 환전 70% 우대', conditions: '하나은행 계좌 보유' },
    { grade: 'platinum', provider: '하나은행', benefit_name: '환율 우대', description: '외화 환전 90% 우대', conditions: '하나은행 계좌 보유' },
    { grade: 'diamond',  provider: '하나은행', benefit_name: '전용 PB 서비스', description: '전담 PB 배정 및 자산관리 서비스', conditions: '하나은행 자산 1억 이상' },
    // 하나카드
    { grade: 'bronze',   provider: '하나카드', benefit_name: '대중교통 캐시백', description: '대중교통 이용 월 1% 캐시백', cashback_rate: 1, conditions: '월 10만원 이상 이용' },
    { grade: 'silver',   provider: '하나카드', benefit_name: '친환경 소비 캐시백', description: '친환경 가맹점 이용 월 2% 캐시백', cashback_rate: 2, conditions: '월 20만원 이상 이용' },
    { grade: 'gold',     provider: '하나카드', benefit_name: '친환경 소비 캐시백', description: '친환경 가맹점 이용 월 3% 캐시백', cashback_rate: 3, conditions: '월 30만원 이상 이용' },
    { grade: 'platinum', provider: '하나카드', benefit_name: '전 가맹점 캐시백', description: '전 가맹점 월 2% 캐시백', cashback_rate: 2, conditions: '월 50만원 이상 이용' },
    { grade: 'diamond',  provider: '하나카드', benefit_name: '전 가맹점 캐시백', description: '전 가맹점 월 3% 캐시백 + 라운지 무료', cashback_rate: 3, conditions: '월 100만원 이상 이용' },
    // 하나증권
    { grade: 'bronze',   provider: '하나증권', benefit_name: '주식 거래 수수료 할인', description: '국내 주식 거래 수수료 10% 할인', discount_rate: 10, conditions: '하나증권 계좌 개설' },
    { grade: 'silver',   provider: '하나증권', benefit_name: '주식 거래 수수료 할인', description: '국내 주식 거래 수수료 20% 할인', discount_rate: 20, conditions: '하나증권 계좌 개설' },
    { grade: 'gold',     provider: '하나증권', benefit_name: '해외주식 수수료 할인', description: '해외 주식 거래 수수료 30% 할인', discount_rate: 30, conditions: '하나증권 해외주식 계좌 보유' },
    { grade: 'platinum', provider: '하나증권', benefit_name: '해외주식 수수료 할인', description: '해외 주식 거래 수수료 50% 할인', discount_rate: 50, conditions: '하나증권 해외주식 계좌 보유' },
    { grade: 'diamond',  provider: '하나증권', benefit_name: 'ESG 펀드 우선 배정', description: 'ESG 펀드 신규 상품 우선 배정 및 수수료 면제', discount_rate: 100, conditions: '하나증권 자산 5000만원 이상' }
  ];

  await Benefit.deleteMany({});
  await Benefit.insertMany(benefits);
  console.log(`✅ Benefit: ${benefits.length}건 저장`);
}

async function main() {
  await mongoose.connect(process.env.MONGO_URI);
  console.log('MongoDB 연결됨');

  if (CSV_BASE) {
    await seedEsgFeatures();
    await seedEcoActivities();
    await seedBonusRules();
  } else {
    console.log('CSV_BASE가 없어 혜택 데이터만 저장합니다.');
  }
  await seedBenefits();

  await mongoose.disconnect();
  console.log('✅ 시드 완료');
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
