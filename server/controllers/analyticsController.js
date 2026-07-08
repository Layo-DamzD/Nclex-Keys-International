const TestResult = require('../models/testResult');
const Question = require('../models/Question');
const User = require('../models/user');
const { NCLEX_CLIENT_NEEDS_CATEGORIES, isValidClientNeed } = require('../constants/clientNeeds');

// @desc    Get question usage by type
// @route   GET /api/admin/analytics/usage-by-type
// @access  Private (admin only)
const getUsageByType = async (req, res) => {
  try {
    const answerUsage = await TestResult.aggregate([
      { $match: { status: 'completed' } },
      { $unwind: '$answers' },
      {
        $project: {
          normalizedType: {
            $trim: {
              input: {
                $toString: {
                  $ifNull: ['$answers.type', '']
                }
              }
            }
          }
        }
      },
      { $match: { normalizedType: { $nin: ['', 'null', 'undefined'] } } },
      { $group: { _id: '$normalizedType', count: { $sum: 1 } } }
    ]);

    let result = answerUsage
      .filter((item) => item._id)
      .map((item) => ({ type: item._id, count: item.count }));

    // Fallback: if no recorded attempts yet, show available question counts by type
    if (result.length === 0) {
      const questionCounts = await Question.aggregate([
        {
          $project: {
            normalizedType: {
              $trim: {
                input: {
                  $toString: {
                    $ifNull: ['$type', '']
                  }
                }
              }
            }
          }
        },
        { $match: { normalizedType: { $nin: ['', 'null', 'undefined'] } } },
        { $group: { _id: '$normalizedType', count: { $sum: 1 } } }
      ]);
      result = questionCounts
        .filter((item) => item._id)
        .map((item) => ({ type: item._id, count: item.count }));
    }

    // Last fallback: count answers with missing type so chart is never blank when there is usage.
    if (result.length === 0) {
      const unknownTypeUsage = await TestResult.aggregate([
        { $match: { status: 'completed' } },
        { $unwind: '$answers' },
        { $group: { _id: null, count: { $sum: 1 } } }
      ]);
      if (unknownTypeUsage[0]?.count) {
        result = [{ type: 'unknown', count: unknownTypeUsage[0].count }];
      }
    }

    res.json(result);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Get success rate by clientNeed (renamed from getSuccessByCategory; old export name kept as alias)
// @route   GET /api/admin/analytics/success-by-client-need
// @access  Private (admin only)
const getSuccessByClientNeed = async (req, res) => {
  try {
    const testResults = await TestResult.find({ status: 'completed' }).populate('answers.questionId');
    const clientNeedStats = {};

    testResults.forEach(result => {
      if (result.answers) {
        result.answers.forEach(answer => {
          if (answer.questionId) {
            // Prefer the question's clientNeed; fall back to legacy answer.category for old snapshots
            const bucket = answer.questionId.clientNeed || answer.clientNeed || answer.category || 'Uncategorized';
            if (!clientNeedStats[bucket]) {
              clientNeedStats[bucket] = { total: 0, correct: 0 };
            }
            clientNeedStats[bucket].total += 1;
            if (answer.isCorrect) {
              clientNeedStats[bucket].correct += 1;
            }
          }
        });
      }
    });

    const result = Object.entries(clientNeedStats).map(([clientNeed, stats]) => ({
      clientNeed,
      successRate: stats.total > 0 ? Math.round((stats.correct / stats.total) * 100) : 0,
      attempts: stats.total
    }));

    res.json(result);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

// Legacy alias — route still imports `getSuccessByCategory`. Do not remove.
const getSuccessByCategory = getSuccessByClientNeed;

// @desc    Get difficulty distribution
// @route   GET /api/admin/analytics/difficulty-distribution
// @access  Private (admin only)
const getDifficultyDistribution = async (req, res) => {
  try {
    const questions = await Question.find();
    const difficultyData = {
      easy: 0,
      medium: 0,
      hard: 0
    };

    questions.forEach(q => {
      if (difficultyData[q.difficulty] !== undefined) {
        difficultyData[q.difficulty] += 1;
      }
    });

    const result = Object.entries(difficultyData)
      .filter(([_, count]) => count > 0)
      .map(([difficulty, count]) => ({ difficulty, count }));

    res.json(result);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Get daily usage trend
// @route   GET /api/admin/analytics/daily-trend
// @access  Private (admin only)
const getDailyTrend = async (req, res) => {
  try {
    const { days = 7 } = req.query;
    const endDate = new Date();
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);

    const testResults = await TestResult.find({
      status: 'completed',
      date: { $gte: startDate, $lte: endDate }
    });

    const dailyData = {};
    
    // Initialize all days
    for (let i = 0; i < days; i++) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      const dateStr = date.toISOString().split('T')[0];
      dailyData[dateStr] = 0;
    }

    testResults.forEach(result => {
      const dateStr = result.date.toISOString().split('T')[0];
      if (dailyData[dateStr] !== undefined) {
        dailyData[dateStr] += result.totalQuestions || 0;
      }
    });

    const result = Object.entries(dailyData)
      .map(([date, count]) => ({ date, count }))
      .sort((a, b) => a.date.localeCompare(b.date));

    res.json(result);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Get most used questions
// @route   GET /api/admin/analytics/most-used
// @access  Private (admin only)
const getMostUsedQuestions = async (req, res) => {
  try {
    const usageAgg = await TestResult.aggregate([
      { $match: { status: 'completed' } },
      { $unwind: '$answers' },
      { $match: { 'answers.questionId': { $exists: true, $ne: null } } },
      {
        $group: {
          _id: '$answers.questionId',
          questionText: { $first: '$answers.questionText' },
          type: { $first: '$answers.type' },
          timesUsed: { $sum: 1 },
          correctCount: {
            $sum: { $cond: [{ $eq: ['$answers.isCorrect', true] }, 1, 0] }
          }
        }
      },
      { $sort: { timesUsed: -1 } },
      { $limit: 10 }
    ]);

    let result = usageAgg.map((q) => ({
      _id: q._id,
      questionText: q.questionText || 'Question',
      type: q.type || 'unknown',
      timesUsed: q.timesUsed || 0,
      successRate: q.timesUsed > 0 ? Math.round((q.correctCount / q.timesUsed) * 100) : 0
    }));

    // Fallback if no test-result answer usage exists yet
    if (result.length === 0) {
      const questions = await Question.find()
        .sort({ createdAt: -1 })
        .limit(10)
        .select('questionText type timesUsed correctAttempts');

      result = questions.map((q) => ({
        _id: q._id,
        questionText: q.questionText,
        type: q.type,
        timesUsed: q.timesUsed || 0,
        successRate: q.timesUsed > 0 ? Math.round((q.correctAttempts / q.timesUsed) * 100) : 0
      }));
    }

    res.json(result);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

// getCategoryStats endpoint has been REMOVED.
// The single-field clientNeed model has no subcategories, so the per-subject
// breakdown is meaningless. Use getClientNeedsStats instead.

// @desc    Get detailed client needs statistics for admin (15 flat categories)
// @route   GET /api/admin/analytics/client-needs-stats
// @access  Private (admin only)
//
// Single-field clientNeed model — no subcategories. Returns:
//   { stats: [{ _id, totalQuestions, totalUsage, successRate }, ...] }
const getClientNeedsStats = async (req, res) => {
  try {
    const questions = await Question.find(
      {
        isDraft: { $ne: true },
        clientNeed: { $in: NCLEX_CLIENT_NEEDS_CATEGORIES }
      },
      '_id clientNeed'
    ).lean();

    const testResults = await TestResult.find({ status: 'completed' }).populate('answers.questionId');

    // Initialize stats for all 15 canonical categories
    const cnStats = {};
    NCLEX_CLIENT_NEEDS_CATEGORIES.forEach(cn => {
      cnStats[cn] = {
        totalQuestions: 0,
        totalUsage: 0,
        correctAttempts: 0
      };
    });

    // Count questions per clientNeed (single-field — no subcategory mapping)
    // EXCLUDE case-study type questions from these subject stats (they have their own tab)
    questions.forEach(q => {
      if (q.type === 'case-study') return;
      const cn = q.clientNeed;
      if (cn && cnStats[cn]) {
        cnStats[cn].totalQuestions += 1;
      }
    });

    // Aggregate usage from test results — prefer question.clientNeed;
    // fall back to answer.clientNeed (new snapshots) or answer.category (legacy snapshots)
    testResults.forEach(result => {
      if (result.answers) {
        result.answers.forEach(answer => {
          const q = answer.questionId;
          if (!q) return;
          if (q.type === 'case-study') return;

          const cn = q.clientNeed || answer.clientNeed || answer.category;
          if (cn && cnStats[cn]) {
            cnStats[cn].totalUsage += 1;
            if (answer.isCorrect) {
              cnStats[cn].correctAttempts += 1;
            }
          }
        });
      }
    });

    // Format response — array of stats sorted alphabetically by clientNeed
    const stats = NCLEX_CLIENT_NEEDS_CATEGORIES
      .slice()
      .sort((a, b) => a.localeCompare(b))
      .map(cn => {
        const s = cnStats[cn];
        return {
          _id: cn,
          totalQuestions: s.totalQuestions,
          totalUsage: s.totalUsage,
          successRate: s.totalUsage > 0
            ? Math.round((s.correctAttempts / s.totalUsage) * 100)
            : 0
        };
      });

    res.json({ stats });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

// getCategoryStats endpoint has been REMOVED.
// The single-field clientNeed model has no subcategories, so the per-subject
// breakdown is meaningless. Use getClientNeedsStats instead.

module.exports = {
  getUsageByType,
  getSuccessByCategory,
  getSuccessByClientNeed,
  getDifficultyDistribution,
  getDailyTrend,
  getMostUsedQuestions,
  getClientNeedsStats
};
