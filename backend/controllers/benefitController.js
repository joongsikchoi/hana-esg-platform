const Benefit = require('../models/Benefit');
const User = require('../models/User');

// GET /benefits/:grade - 등급별 혜택 조회
exports.getByGrade = async (req, res) => {
  try {
    const { grade } = req.params;
    const validGrades = ['bronze', 'silver', 'gold', 'platinum', 'diamond'];
    if (!validGrades.includes(grade)) {
      return res.status(400).json({ success: false, message: `grade는 ${validGrades.join(', ')} 중 하나여야 합니다.` });
    }

    const benefits = await Benefit.find({ grade }).sort({ provider: 1 });

    const grouped = benefits.reduce((acc, b) => {
      if (!acc[b.provider]) acc[b.provider] = [];
      acc[b.provider].push(b);
      return acc;
    }, {});

    return res.status(200).json({ success: true, grade, data: grouped });
  } catch (error) {
    console.error('getByGrade error:', error);
    return res.status(500).json({ success: false, message: 'Failed to get benefits.' });
  }
};

// GET /benefits/user/:user_id - 사용자 등급에 맞는 혜택 조회
exports.getByUser = async (req, res) => {
  try {
    const { user_id } = req.params;

    const user = await User.findOne(
      { $or: [{ user_id }, { email: user_id }] },
      'grade'
    );
    if (!user) return res.status(404).json({ success: false, message: 'User not found.' });

    const benefits = await Benefit.find({ grade: user.grade }).sort({ provider: 1 });

    const grouped = benefits.reduce((acc, b) => {
      if (!acc[b.provider]) acc[b.provider] = [];
      acc[b.provider].push(b);
      return acc;
    }, {});

    return res.status(200).json({ success: true, grade: user.grade, data: grouped });
  } catch (error) {
    console.error('getByUser error:', error);
    return res.status(500).json({ success: false, message: 'Failed to get benefits.' });
  }
};
