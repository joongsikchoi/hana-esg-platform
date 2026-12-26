const User = require('../models/User');
const EsgFeatures = require('../models/EsgFeatures');
const EcoActivity = require('../models/EcoActivity');
const Benefit = require('../models/Benefit');

// AI 서버 주소 (.env의 AI_MODULE_URL로 바꿀 수 있음)
const AI_MODULE_URL = process.env.AI_MODULE_URL || 'http://host.docker.internal:8001';

// Mock AI 응답 생성
function mockAiAnalysis(features) {
  const base = (features.esg_spend_ratio || 0) * 30
    + (features.public_esg_score || 0) * 0.5
    + (features.total_e_score_12m || 0) * 0.1
    + (features.eco_activity_count_12m || 0) * 1.5
    + (features.volunteer_hours_12m || 0) * 0.8;

  const esg_score = Math.min(100, Math.max(0, Math.round(base)));
  const e_score = Math.min(100, Math.round((features.total_e_score_12m || 0) * 0.3 + (features.eco_activity_count_12m || 0) * 2));
  const s_score = Math.min(100, Math.round((features.volunteer_hours_12m || 0) * 2 + (features.blood_donation_count || 0) * 5));
  const g_score = Math.min(100, Math.round((features.saving_rate || 0) * 50 + (features.income_stability || 0) * 30));

  let grade;
  if (esg_score >= 80) grade = 'diamond';
  else if (esg_score >= 60) grade = 'platinum';
  else if (esg_score >= 40) grade = 'gold';
  else if (esg_score >= 20) grade = 'silver';
  else grade = 'bronze';

  const recommended_actions = [];
  if ((features.public_transit_amount || 0) < 50000) recommended_actions.push('대중교통 이용을 늘려보세요');
  if ((features.eco_activity_count_12m || 0) < 5) recommended_actions.push('친환경 활동(텀블러 사용, 전자영수증 등)에 참여해보세요');
  if ((features.volunteer_hours_12m || 0) < 5) recommended_actions.push('봉사활동 참여로 S 점수를 높여보세요');
  if ((features.avg_mom_saving_rate || 0) < 0) recommended_actions.push('전월 대비 전력 사용량 절감에 도전해보세요');
  if (recommended_actions.length === 0) recommended_actions.push('훌륭한 ESG 실천을 유지해주세요!');

  return { esg_score, e_score, s_score, g_score, grade, recommended_actions,
    feedback: `ESG 종합 점수 ${esg_score}점으로 ${grade} 등급입니다.` };
}

// POST /esg/features - ESG 피처 데이터 저장
exports.saveFeatures = async (req, res) => {
  try {
    const { user_id, ...featureData } = req.body;
    if (!user_id) return res.status(400).json({ success: false, message: 'user_id is required.' });

    const features = await EsgFeatures.findOneAndUpdate(
      { user_id },
      { user_id, ...featureData, recorded_at: new Date() },
      { upsert: true, new: true }
    );

    return res.status(200).json({ success: true, data: features });
  } catch (error) {
    console.error('saveFeatures error:', error);
    return res.status(500).json({ success: false, message: 'Failed to save ESG features.' });
  }
};

// POST /esg/analyze/:user_id - AI 모델 호출하여 점수 분석 및 저장
exports.analyze = async (req, res) => {
  try {
    const { user_id } = req.params;

    // 1. DB에서 사용자 ESG 피처 데이터 가져오기
    const features = await EsgFeatures.findOne({ user_id });
    if (!features) return res.status(404).json({ success: false, message: 'ESG features not found for this user.' });

    let result;

    if (AI_MODULE_URL) {
      // AI 서버(main.py)의 UserData 클래스 이름 매칭
      const aiPayload = {
        // DB의 continuous_months -> AI의 continuous_months (정수로 반올림)
        continuous_months: Math.round(features.continuous_months) || 12,

        // DB의 public_transit_amount -> AI의 eco_purchase_amt
        eco_purchase_amt: Math.round(features.public_transit_amount) || 0,

        // DB의 eco_activity_count_12m -> AI의 transit_usage_cnt
        transit_usage_cnt: Math.round(features.eco_activity_count_12m) || 0,

        // DB의 volunteer_hours_12m -> AI의 volunteer_hours
        volunteer_hours: Math.round(features.volunteer_hours_12m) || 0,

        // DB의 micro_payment_cnt -> AI의 micro_payment_cnt
        micro_payment_cnt: Math.round(features.micro_payment_cnt) || 0,

        // DB의 refund_abuse_cnt -> AI의 refund_abuse_cnt
        refund_abuse_cnt: Math.round(features.refund_abuse_cnt) || 0
      };

      try {
        // 2. FastAPI 서버로 분석 요청 보내기
        const response = await fetch(AI_MODULE_URL + '/analyze_esg_tier', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(aiPayload)
        });
        
        const aiResult = await response.json();

        // 3. AI 서버 응답 처리 (Success / Abuse)
        if (aiResult.status === "Success") {
          result = {
            grade: aiResult.predicted_tier.toLowerCase(), // 'Gold' -> 'gold'
            esg_score: 95, 
            e_score: 90, s_score: 90, g_score: 100,
            feedback: aiResult.financial_benefit,
            recommended_actions: ["계속해서 훌륭한 ESG 실천을 유지해주세요!"]
          };
        } else {
          // AI가 어뷰징 감지 시
          result = {
            grade: 'bronze',
            esg_score: 0, e_score: 0, s_score: 0, g_score: 0,
            feedback: aiResult.message || "활동 내역 확인을 위해 혜택이 잠시 제한됩니다.",
            recommended_actions: ["비정상적인 활동 패턴이 확인되었습니다."]
          };
        }
      } catch (err) {
        console.error("AI 서버 통신 실패:", err);
        result = mockAiAnalysis(features.toObject()); // 파이썬 꺼져있으면 Mock으로 방어
      }
    } else {
      result = mockAiAnalysis(features.toObject());
    }

    // 4. 분석된 결과를 User에 최종 저장
    await User.findOneAndUpdate(
      { $or: [{ user_id }, { email: user_id }] },
      {
        $set: {
          user_id,
          grade: result.grade,
          esg_result: {
            esg_score: result.esg_score,
            e_score: result.e_score,
            s_score: result.s_score,
            g_score: result.g_score,
            feedback: result.feedback,
            recommended_actions: result.recommended_actions,
            analyzed_at: new Date()
          }
        }
      },
      { upsert: true }
    );

    return res.status(200).json({ success: true, data: result });
  } catch (error) {
    console.error('analyze error:', error);
    return res.status(500).json({ success: false, message: 'Failed to analyze ESG data.' });
  }
};

// GET /esg/result/:user_id - ESG 결과 조회
exports.getResult = async (req, res) => {
  try {
    const { user_id } = req.params;

    const user = await User.findOne(
      { $or: [{ user_id }, { email: user_id }] },
      '-password'
    );
    if (!user) return res.status(404).json({ success: false, message: 'User not found.' });
    if (!user.esg_result || !user.esg_result.esg_score) {
      return res.status(404).json({ success: false, message: 'ESG 분석 결과가 없습니다. /esg/analyze를 먼저 실행하세요.' });
    }

    return res.status(200).json({
      success: true,
      data: {
        user_id,
        grade: user.grade,
        esg_result: user.esg_result
      }
    });
  } catch (error) {
    console.error('getResult error:', error);
    return res.status(500).json({ success: false, message: 'Failed to get ESG result.' });
  }
};

// GET /esg/activities/:user_id - 친환경 활동 내역 조회
exports.getActivities = async (req, res) => {
  try {
    const { user_id } = req.params;
    const { limit = 20, page = 1 } = req.query;

    const activities = await EcoActivity.find({ user_id })
      .sort({ activity_date: -1 })
      .skip((page - 1) * limit)
      .limit(Number(limit));

    const total = await EcoActivity.countDocuments({ user_id });

    return res.status(200).json({ success: true, data: activities, total, page: Number(page) });
  } catch (error) {
    console.error('getActivities error:', error);
    return res.status(500).json({ success: false, message: 'Failed to get activities.' });
  }
};

// POST /esg/activities - ESG 활동 내역 저장
exports.addActivity = async (req, res) => {
  try {
    const { user_id, activity_type, activity_name, description, points, activity_date } = req.body;

    // 1. 필수 데이터가 다 왔는지 확인
    if (!user_id || !activity_type || !activity_name || !points) {
      return res.status(400).json({ success: false, message: '필수 데이터가 누락되었습니다.' });
    }

    // 2. 새로운 활동 내역 생성
    const newActivity = new EcoActivity({
      user_id,
      activity_type,
      activity_name,
      description,
      points,
      activity_date: activity_date ? new Date(activity_date) : new Date()
    });

    // 3. 몽고DB에 저장
    await newActivity.save();

    return res.status(201).json({ success: true, data: newActivity });
  } catch (error) {
    console.error('addActivity error:', error);
    return res.status(500).json({ success: false, message: '활동 내역 저장에 실패했습니다.' });
  }
};