const TestResult = require('../models/testResult');
const Question = require('../models/Question');
const User = require('../models/user');
const { NCLEX_CLIENT_NEEDS_CATEGORIES, isValidClientNeed, normalizeClientNeed } = require('../constants/clientNeeds');

// Questions get deleted while old TestResults still reference them; Mongoose
// nulls those populated refs, which used to silently drop ~87% of recorded
// attempts from the client-need charts. Most answers carry a questionText
// snapshot, so we recover the clientNeed by matching the normalized stem
// against the questions that still exist.
const normStem = (s) => String(s || '').replace(/[\u2018\u2019'`]/g, '').replace(/[\u201C\u201D]/g, '').replace(/\s+/g, ' ').trim().toLowerCase().slice(0, 80);

let stemMapCache = null, stemMapCacheAt = 0;
async function getStemClientNeedMap() {
  // 60s cache — admin analytics does not need stem-perfect freshness
  if (stemMapCache && Date.now() - stemMapCacheAt < 60000) return stemMapCache;
  const docs = await Question.find({}, 'questionText clientNeed type').lean();
  const map = new Map();
  for (const d of docs) {
    const k = normStem(d.questionText);
    if (k && d.clientNeed && !map.has(k)) map.set(k, d.clientNeed);
  }
  stemMapCache = map; stemMapCacheAt = Date.now();
  return map;
}

function resolveClientNeed(answer, populatedQuestion, stemMap) {
  if (populatedQuestion && populatedQuestion.clientNeed) return populatedQuestion.clientNeed;
  const viaStem = stemMap && stemMap.get(normStem(answer.questionText));
  if (viaStem) return viaStem;
  // Pre-cleanup-era snapshots carry category/subcategory instead of clientNeed;
  // recover the client need when the snapshot value is (or normalizes to) a
  // canonical one. Anything else stays honestly 'Uncategorized'.
  return normalizeClientNeed(answer.category)
    || normalizeClientNeed(answer.subcategory)
    || 'Uncategorized';
}

// Legacy per-answer type labels recorded before the type system was unified
const LEGACY_TYPE_LABELS = {
  'bow-tie': 'bowtie',
  'bowtie ': 'bowtie',
  mc: 'multiple-choice',
  mcq: 'multiple-choice',
  'multiple choice': 'multiple-choice',
  'select-all-that-apply': 'sata',
  'multiple response': 'sata',
  'trend': 'cloze-dropdown',
};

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

    // Merge legacy labels ("bow-tie" -> "bowtie", etc.) so the pie shows one
    // slice per real question type
    const merged = new Map();
    for (const item of answerUsage) {
      const label = LEGACY_TYPE_LABELS[String(item._id || '').toLowerCase().trim()] || String(item._id || '').trim();
      if (!label || label === 'null' || label === 'undefined') continue;
      merged.set(label, (merged.get(label) || 0) + item.count);
    }
    let result = [...merged.entries()]
      .map(([type, count]) => ({ type, count }))
      .sort((a, b) => b.count - a.count);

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
    const [testResults, stemMap] = await Promise.all([
      TestResult.find({ status: 'completed' }).populate('answers.questionId'),
      getStemClientNeedMap(),
    ]);
    const clientNeedStats = {};

    testResults.forEach(result => {
      if (result.answers) {
        result.answers.forEach(answer => {
          // Dangling questionId (question deleted) -> Mongoose leaves null;
          // recover the clientNeed from the answer's questionText snapshot
          const bucket = resolveClientNeed(answer, answer.questionId, stemMap);
          if (!clientNeedStats[bucket]) {
            clientNeedStats[bucket] = { total: 0, correct: 0 };
          }
          clientNeedStats[bucket].total += 1;
          if (answer.isCorrect) {
            clientNeedStats[bucket].correct += 1;
          }
        });
      }
    });

    const result = Object.entries(clientNeedStats).map(([clientNeed, stats]) => ({
      clientNeed,
      successRate: stats.total > 0 ? Math.round((stats.correct / stats.total) * 100) : 0,
      attempts: stats.total
    })).sort((a, b) => b.attempts - a.attempts);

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
    const [questions, testResults, stemMap] = await Promise.all([
      Question.find(
        {
          isDraft: { $ne: true },
          clientNeed: { $in: NCLEX_CLIENT_NEEDS_CATEGORIES }
        },
        '_id clientNeed'
      ).lean(),
      TestResult.find({ status: 'completed' }).populate('answers.questionId'),
      getStemClientNeedMap(),
    ]);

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
          // Skip case studies (own tab). For dangling refs use the answer's
          // type snapshot; for live refs use the populated question.
          if (q) {
            if (q.type === 'case-study') return;
          } else if (String(answer.type || '').toLowerCase() === 'case-study') {
            return;
          }

          const cn = resolveClientNeed(answer, q, stemMap);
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
