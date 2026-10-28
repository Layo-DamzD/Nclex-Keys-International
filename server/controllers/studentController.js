const { default: mongoose } = require('mongoose');
const crypto = require('crypto');
const User = require('../models/user');
const TestResult = require('../models/testResult');
const CatSession = require('../models/CatSession');
const Activity = require('../models/Activity');
const Test = require('../models/Test');
const CaseStudy = require('../models/CaseStudy');
const Question = require('../models/Question');
const StudyMaterial = require('../models/StudyMaterial');
const Feedback = require('../models/Feedback');
const ExamSupportMessage = require('../models/ExamSupportMessage');
const { sendExamSupportUsageEmail, sendCPRReportEmail } = require('../services/emailService');
const { NCLEX_CLIENT_NEEDS_CATEGORIES, SUBJECT_CATEGORIES, isValidClientNeed, isValidCategory, normalizeClientNeed } = require('../constants/clientNeeds');

const MAX_FCM_TOKENS_PER_STUDENT = 8;

// ── Highlight question evaluation (shared: regular tests + CAT) ──
// Normalizes a phrase: collapse whitespace, lowercase, strip edge punctuation.
const normalizeHighlightPhrase = (s) => {
  let out = String(s ?? '').replace(/\s+/g, ' ').trim().toLowerCase();
  out = out.replace(/^[^0-9a-z%]+/, '').replace(/[^0-9a-z%]+$/, '').trim();
  return out;
};

/**
 * Evaluate a highlight answer against correctAnswer's '|'-separated phrases.
 * userAnswer: array of selected phrases (new UI) OR a single string (legacy).
 * Matching is one-to-one with containment tolerance, so a user who selects a
 * slightly larger span that CONTAINS a correct phrase still gets credit.
 * All-or-nothing: every correct phrase must be matched and no extras.
 */
const evaluateHighlightAnswer = (userAnswer, correctAnswer) => {
  const totalMarks = 1;
  const correctOptions = String(correctAnswer ?? '').split('|').map(normalizeHighlightPhrase).filter(Boolean);
  if (!correctOptions.length) return { isCorrect: false, earnedMarks: 0, totalMarks };

  const userOpts = [...new Set(
    (Array.isArray(userAnswer) ? userAnswer : [userAnswer])
      .map(normalizeHighlightPhrase)
      .filter(Boolean)
  )];
  if (!userOpts.length) return { isCorrect: false, earnedMarks: 0, totalMarks };

  // Legacy single-phrase answer: any overlap counts (old behavior, improved)
  if (!Array.isArray(userAnswer)) {
    const u = userOpts[0];
    const isCorrect = correctOptions.some(c => c === u || c.includes(u) || u.includes(c));
    return { isCorrect, earnedMarks: isCorrect ? 1 : 0, totalMarks };
  }

  // Multi-phrase: greedy one-to-one matching (equality or containment)
  const remaining = [...correctOptions];
  let matched = 0;
  for (const u of userOpts) {
    const i = remaining.findIndex(c => c === u || c.includes(u) || u.includes(c));
    if (i !== -1) { remaining.splice(i, 1); matched++; }
  }
  const isCorrect = userOpts.length === correctOptions.length && matched === correctOptions.length;
  return { isCorrect, earnedMarks: isCorrect ? 1 : 0, totalMarks };
};

// @desc    Submit test results
// @route   POST /api/student/submit-test
// @access  Private
const submitTest = async (req, res) => {
  try {
    const { testName, results, totalQuestions, timeTaken, passed, isCustomTest = false, proctoring = null, testId = null, inProgressResultId = null, autoSubmitted = false, autoSubmitReason = null } = req.body;
    const studentId = req.user.id;

    // If an in_progress TestResult was provided, update it instead of creating a new one
    if (inProgressResultId) {
      const existingResult = await TestResult.findOne({
        _id: inProgressResultId,
        student: studentId,
        status: 'in_progress',
      });
      if (existingResult) {
        // Will update this record at the end instead of creating new
        req._existingInProgressResult = existingResult;
      }
    }

    const user = await User.findById(studentId);
    if (!Array.isArray(user.customTestUsedQuestions)) {
      user.customTestUsedQuestions = [];
    }
    if (!Array.isArray(user.customTestOmittedQuestions)) {
      user.customTestOmittedQuestions = [];
    }

    const isAnswered = (answer) => {
      if (answer === undefined || answer === null) return false;
      if (typeof answer === 'string') return answer.trim().length > 0;
      if (Array.isArray(answer)) return answer.length > 0;
      if (typeof answer === 'object') return Object.keys(answer).length > 0;
      return true;
    };

    // Pre-track seen questions and omitted questions (these don't depend on correctness evaluation)
    const questionIds = [...new Set(results.map((r) => String(r.questionId)).filter(Boolean))];

    // Fetch question docs first so we can map sub-question IDs to parent case-study IDs
    // This is needed BEFORE the tracking loop so case-study counters use parent IDs
    let questionDocs = await Question.find({ _id: { $in: questionIds } })
      .select('_id type clientNeed questionText questionImageUrl options correctAnswer rationale rationaleImageUrl matrixRows matrixColumns hotspotImageUrl hotspotTargets clozeTemplate clozeBlanks scenario sections caseStudyType questions');

    // For case-study sub-questions, also fetch the parent case-study documents.
    const foundIds = new Set(questionDocs.map(q => String(q._id)));
    const missingIds = questionIds.filter(id => !foundIds.has(String(id)));
    if (missingIds.length > 0) {
      const parentCaseStudies = await Question.find({
        type: 'case-study',
        'questions._id': { $in: missingIds }
      }).select('_id type clientNeed questions scenario sections caseStudyType');
      for (const parent of parentCaseStudies) {
        if (!foundIds.has(String(parent._id))) {
          questionDocs.push(parent);
        }
      }
    }

    const questionMap = new Map(questionDocs.map((q) => [String(q._id), q]));

    // Build maps for sub-question resolution
    const subQuestionMap = new Map();
    const subQToParentMap = new Map();
    for (const doc of questionDocs) {
      if (doc.type === 'case-study' && Array.isArray(doc.questions)) {
        for (const subQ of doc.questions) {
          if (subQ._id) {
            subQuestionMap.set(String(subQ._id), subQ);
            subQToParentMap.set(String(subQ._id), String(doc._id));
          }
        }
      }
    }

    for (const result of results) {
      let qid = result.questionId;
      const qidStr = String(qid);

      // For case-study sub-questions, use the parent case-study ID for tracking
      const parentQid = subQToParentMap.get(qidStr);
      const trackingId = parentQid || qidStr;

      // Add to seenQuestions if not already there
      if (!user.seenQuestions.some((id) => String(id) === String(trackingId))) {
        user.seenQuestions.push(trackingId);
      }

      // Track Create Test analytics per student without removing global availability.
      if (isCustomTest && !user.customTestUsedQuestions.some((id) => String(id) === String(trackingId))) {
        user.customTestUsedQuestions.push(trackingId);
      }

      if (isCustomTest) {
        const omitted = !isAnswered(result?.userAnswer);
        const hasOmitted = user.customTestOmittedQuestions.some((id) => String(id) === String(trackingId));
        if (omitted && !hasOmitted) {
          user.customTestOmittedQuestions.push(trackingId);
        } else if (!omitted && hasOmitted) {
          user.customTestOmittedQuestions = user.customTestOmittedQuestions.filter((id) => String(id) !== String(trackingId));
        }
      }
    }

    // Server-side answer normalization helper (mirrors client-side normalizeToLetter)
    const serverNormalizeToLetter = (answer) => {
      if (answer === null || answer === undefined) return '';
      const str = String(answer).trim().toUpperCase();
      if (/^[A-Z]$/.test(str)) return str;
      const numMatch = str.match(/^(\d+)$/);
      if (numMatch) {
        const num = parseInt(numMatch[1], 10);
        if (num >= 1 && num <= 26) return String.fromCharCode(64 + num);
      }
      const optionMatch = str.match(/OPTION\s*(\d+)/i);
      if (optionMatch) {
        const num = parseInt(optionMatch[1], 10);
        if (num >= 1 && num <= 26) return String.fromCharCode(64 + num);
      }
      return str;
    };

    // Resolve a value to a letter by matching against options text (for text-based correctAnswers)
    const serverResolveToLetter = (val, options) => {
      const s = String(val ?? '').trim();
      if (!s) return null;
      const norm = serverNormalizeToLetter(s);
      if (/^[A-Z]$/.test(norm)) return norm;
      const num = parseInt(s, 10);
      if (num >= 1 && num <= 26 && String(num) === s) return String.fromCharCode(64 + num);
      // Match against option text
      if (Array.isArray(options)) {
        const lower = s.toLowerCase();
        for (let i = 0; i < options.length; i++) {
          if (options[i] && String(options[i]).trim().toLowerCase() === lower) {
            return String.fromCharCode(65 + i);
          }
        }
        // Partial match fallback
        for (let i = 0; i < options.length; i++) {
          if (options[i]) {
            const optLower = String(options[i]).toLowerCase();
            if (optLower.includes(lower) || lower.includes(optLower)) {
              return String.fromCharCode(65 + i);
            }
          }
        }
      }
      return null;
    };

    // Server-side answer evaluation
    // Use client-provided correctAnswer/options as PRIMARY (what the student saw at test time),
    // with DB values as FALLBACK (for data that client didn't send).
    // This ensures consistency: evaluation matches what's displayed in review.
    const serverEvaluateAnswer = (result, q) => {
      const userAnswer = result.userAnswer;
      // Prefer client's stored correctAnswer (what student saw) over DB (may have been edited since)
      const correctAnswer = result.correctAnswer || q?.correctAnswer;
      const type = result.type || q?.type;
      // Prefer client's stored options (what student saw) over DB
      const opts = result.options || q?.options || [];

      if (type === 'multiple-choice') {
        const normUser = serverNormalizeToLetter(userAnswer);
        // Try letter match first, then text match
        const normCorrect = serverNormalizeToLetter(correctAnswer);
        let resolvedCorrect = normCorrect;
        if (!/^[A-Z]$/.test(normCorrect)) {
          const textMatch = serverResolveToLetter(correctAnswer, opts);
          if (textMatch) resolvedCorrect = textMatch;
        }
        return { isCorrect: normUser === resolvedCorrect && normUser !== '', earnedMarks: (normUser === resolvedCorrect && normUser !== '') ? 1 : 0, totalMarks: 1 };
      }

      if (type === 'sata') {
        const parseToArray = (answer, useTextMatch) => {
          if (!answer) return [];
          if (Array.isArray(answer)) return answer.map(v => useTextMatch ? (serverResolveToLetter(v, opts) || serverNormalizeToLetter(v)) : serverNormalizeToLetter(v)).filter(Boolean);
          const str = String(answer).trim();
          if (str.includes(',')) return str.split(',').map(v => {
            const resolved = serverResolveToLetter(v.trim(), opts);
            return resolved || serverNormalizeToLetter(v.trim());
          }).filter(Boolean);
          if (str.includes(';')) return str.split(';').map(v => {
            const resolved = serverResolveToLetter(v.trim(), opts);
            return resolved || serverNormalizeToLetter(v.trim());
          }).filter(Boolean);
          if (/^[A-Za-z]+$/.test(str) && str.length <= 26) return str.toUpperCase().split('').filter(c => /[A-Z]/.test(c));
          if (str.includes(' ')) return str.split(/\s+/).map(v => {
            const resolved = serverResolveToLetter(v.trim(), opts);
            return resolved || serverNormalizeToLetter(v.trim());
          }).filter(Boolean);
          const resolved = serverResolveToLetter(str, opts);
          return resolved ? [resolved] : (serverNormalizeToLetter(str) ? [serverNormalizeToLetter(str)] : []);
        };
        const userArr = [...new Set(Array.isArray(userAnswer) ? userAnswer.map(v => {
          const resolved = serverResolveToLetter(v, opts);
          return resolved || serverNormalizeToLetter(v);
        }).filter(Boolean) : parseToArray(userAnswer, true))];
        const correctArr = [...new Set(parseToArray(correctAnswer, true))];
        // Per-option scoring: each correct option = 1 point
        // totalMarks = number of correct options
        // earnedMarks = correctPicked - wrongPicked (capped at 0)
        const totalMarks = correctArr.length || 1;
        const correctPicked = userArr.filter(c => correctArr.includes(c)).length;
        const wrongPicked = userArr.filter(c => !correctArr.includes(c)).length;
        const earnedMarks = Math.max(0, correctPicked - wrongPicked);
        const isCorrect = earnedMarks >= totalMarks ? true : false; // partial counts as incorrect (per user spec)
        return { isCorrect, earnedMarks, totalMarks };
      }

      if (type === 'fill-blank') {
        if (!userAnswer || !correctAnswer) return { isCorrect: false, earnedMarks: 0, totalMarks: 1 };
        const acceptable = String(correctAnswer).split(';').map(a => a.trim().toLowerCase());
        const isCorrect = acceptable.includes(String(userAnswer).trim().toLowerCase());
        return { isCorrect, earnedMarks: isCorrect ? 1 : 0, totalMarks: 1 };
      }

      if (type === 'highlight') {
        return evaluateHighlightAnswer(userAnswer, correctAnswer);
      }

      if (type === 'drag-drop') {
        const isCorrect = String(userAnswer || '') === String(correctAnswer || '');
        return { isCorrect, earnedMarks: isCorrect ? 1 : 0, totalMarks: 1 };
      }

      if (type === 'matrix') {
        const rows = result.matrixRows || q?.matrixRows;
        if (!userAnswer || !Array.isArray(userAnswer) || !Array.isArray(rows) || rows.length === 0) return { isCorrect: false, earnedMarks: 0, totalMarks: rows?.length || 0 };
        let totalCorrect = 0;
        let totalCells = 0;
        let earnedMarks = 0;
        for (let i = 0; i < rows.length; i++) {
          const row = rows[i];
          let correctCols = [];
          if (Array.isArray(row.correctColumns) && row.correctColumns.length > 0) {
            correctCols = row.correctColumns;
          } else if (row.correctColumn !== undefined && row.correctColumn !== null) {
            correctCols = [row.correctColumn];
          }
          totalCells += correctCols.length;
          const userCols = Array.isArray(userAnswer[i]) ? userAnswer[i] : (userAnswer[i] !== undefined ? [userAnswer[i]] : []);
          const correctPicked = userCols.filter(c => correctCols.includes(c)).length;
          const wrongPicked = userCols.filter(c => !correctCols.includes(c)).length;
          const rowEarned = Math.max(0, correctPicked - wrongPicked * 0.5);
          earnedMarks += rowEarned;
          totalCorrect += correctPicked;
        }
        return {
          isCorrect: totalCorrect === totalCells && earnedMarks === totalCells ? true : false, // partial counts as incorrect (per user spec)
          earnedMarks: Math.round(earnedMarks * 100) / 100,
          totalMarks: totalCells || rows.length || 0
        };
      }

      if (type === 'hotspot') {
        const isCorrect = String(userAnswer || '').trim() === String(correctAnswer || '').trim();
        return { isCorrect, earnedMarks: isCorrect ? 1 : 0, totalMarks: 1 };
      }

      if (type === 'bowtie') {
        if (!userAnswer || !correctAnswer || typeof userAnswer !== 'object' || typeof correctAnswer !== 'object') return { isCorrect: false, earnedMarks: 0, totalMarks: 1 };
        const requiredKeys = ['condition', 'actionLeft', 'actionRight', 'parameterLeft', 'parameterRight'];
        const isCorrect = requiredKeys.every(key => String(userAnswer?.[key] || '').trim() === String(correctAnswer?.[key] || '').trim());
        return { isCorrect, earnedMarks: isCorrect ? 1 : 0, totalMarks: 1 };
      }

      if (type === 'cloze-dropdown') {
        if (!userAnswer || !correctAnswer || typeof correctAnswer !== 'object') return { isCorrect: false, earnedMarks: 0, totalMarks: 1 };
        const expectedKeys = Object.keys(correctAnswer);
        if (!expectedKeys.length) return { isCorrect: false, earnedMarks: 0, totalMarks: 1 };
        const isCorrect = expectedKeys.every(key => String(userAnswer?.[key] || '').trim() === String(correctAnswer[key] || '').trim());
        return { isCorrect, earnedMarks: isCorrect ? 1 : 0, totalMarks: 1 };
      }

      // Fallback: use client-provided evaluation
      return { isCorrect: result.isCorrect || false, earnedMarks: result.earnedMarks ?? (result.isCorrect ? 1 : 0), totalMarks: result.totalMarks ?? 1 };
    };

    const enrichedAnswers = results.map((result) => {
      const qidStr = String(result.questionId);
      // Check top-level questions first, then case-study sub-questions
      const q = questionMap.get(qidStr) || subQuestionMap.get(qidStr);
      // Re-evaluate answer server-side using the correctAnswer from the database
      const evaluation = serverEvaluateAnswer(result, q);
      return {
        ...result,
        type: result.type || q?.type,
        clientNeed: result.clientNeed || q?.clientNeed,
        // Backward-compat mirrors for old analytics readers that still read answer.category/answer.subcategory
        category: result.clientNeed || q?.clientNeed || result.category || q?.category,
        subcategory: '',
        questionText: result.questionText || q?.questionText,
        questionImageUrl: result.questionImageUrl || q?.questionImageUrl,
        options: result.options || q?.options,
        correctAnswer: result.correctAnswer || q?.correctAnswer,
        rationale: result.rationale || q?.rationale,
        rationaleImageUrl: result.rationaleImageUrl || q?.rationaleImageUrl,
        hotspotImageUrl: result.hotspotImageUrl || q?.hotspotImageUrl,
        hotspotTargets: result.hotspotTargets || q?.hotspotTargets,
        clozeTemplate: result.clozeTemplate || q?.clozeTemplate,
        clozeBlanks: result.clozeBlanks || q?.clozeBlanks,
        matrixRows: result.matrixRows || q?.matrixRows,
        matrixColumns: result.matrixColumns || q?.matrixColumns,
        // Override client-provided evaluation with server-side evaluation
        isCorrect: evaluation.isCorrect,
        earnedMarks: evaluation.earnedMarks,
        totalMarks: evaluation.totalMarks,
      };
    });

    // Track incorrect questions using SERVER-EVALUATED results
    // subQToParentMap was already built above — reuse it here
    for (const enriched of enrichedAnswers) {
      let qid = enriched.questionId;
      // For case-study sub-questions, use the parent case-study ID instead
      const parentId = subQToParentMap.get(String(qid));
      if (parentId) {
        qid = parentId;
      }
      if (enriched.isCorrect === true) {
        // If answered correctly, remove from incorrect questions if present.
        // ALSO track that this question was successfully re-attempted (for the
        // "Correct on Reattempt" counter in Create Test). We only add to
        // correctOnReattemptQuestions if it was previously in incorrectQuestions.
        const wasIncorrect = user.incorrectQuestions.some(
          item => item.questionId.toString() === String(qid)
        );
        user.incorrectQuestions = user.incorrectQuestions.filter(
          item => item.questionId.toString() !== String(qid)
        );
        if (wasIncorrect) {
          // Initialize the array if missing (legacy users)
          if (!user.correctOnReattemptQuestions) user.correctOnReattemptQuestions = [];
          if (!user.correctOnReattemptQuestions.some(id => String(id) === String(qid))) {
            user.correctOnReattemptQuestions.push(qid);
          }
        }
      } else {
        // Handle incorrect questions
        const existing = user.incorrectQuestions.find(
          item => item.questionId.toString() === String(qid)
        );
        if (existing) {
          existing.attemptCount += 1;
          existing.lastAttempted = new Date();
        } else {
          user.incorrectQuestions.push({
            questionId: qid,
            attemptCount: 1,
            lastAttempted: new Date()
          });
        }
        // If the student gets it wrong again, remove from correctOnReattemptQuestions
        // (it's no longer "correct on reattempt" — it's currently incorrect)
        if (user.correctOnReattemptQuestions && user.correctOnReattemptQuestions.length > 0) {
          user.correctOnReattemptQuestions = user.correctOnReattemptQuestions.filter(
            id => String(id) !== String(qid)
          );
        }
      }
    }

    await user.save();

    const earnedScore = enrichedAnswers.reduce((sum, row) => (
      sum + Number(row?.earnedMarks ?? (row?.isCorrect === true ? 1 : 0))
    ), 0);
    const possibleScore = enrichedAnswers.reduce((sum, row) => (
      sum + Number(row?.totalMarks ?? 1)
    ), 0) || Math.max(enrichedAnswers.length, 1);
    const computedPercentage = Math.round((earnedScore / possibleScore) * 100);
    const correctAnswerCount = enrichedAnswers.filter(r => r.isCorrect === true).length;

    // 1 answer = 1 point: totalQuestions is the actual number of answer entries (including sub-questions)
    const actualAnswerCount = enrichedAnswers.length;

    // Save test result with full answer details
    let testResult;
    const now = new Date();
    if (req._existingInProgressResult) {
      // Update the existing in_progress record
      testResult = req._existingInProgressResult;
      testResult.testId = testId ? new mongoose.Types.ObjectId(testId) : undefined;
      testResult.testName = testName;
      testResult.score = correctAnswerCount;
      testResult.totalQuestions = actualAnswerCount;
      testResult.totalPoints = Math.round(possibleScore);
      testResult.earnedPoints = Number(earnedScore.toFixed(2));
      testResult.timeTaken = timeTaken;
      testResult.percentage = computedPercentage;
      testResult.passed = typeof passed === 'boolean' ? passed : computedPercentage >= 70;
      testResult.answers = enrichedAnswers;
      // Merge proctoring payload into existing proctoring object (preserves
      // snapshots/violations that were streamed in during the test)
      if (proctoring) {
        testResult.proctoring = {
          ...(testResult.proctoring?.toObject?.() || testResult.proctoring || {}),
          ...proctoring,
          autoSubmitted,
          autoSubmitReason
        };
      } else if (testResult.proctoring) {
        // Mark auto-submit flag even if no new proctoring payload
        testResult.proctoring.autoSubmitted = autoSubmitted;
        testResult.proctoring.autoSubmitReason = autoSubmitReason;
      }
      testResult.status = 'completed';
      testResult.startTime = testResult.startTime || testResult.createdAt;
      testResult.endTime = now;
      testResult.testSessionData = undefined; // Clear session data
      await testResult.save();
    } else {
      testResult = new TestResult({
        student: studentId,
        testId: testId ? new mongoose.Types.ObjectId(testId) : undefined,
        testName,
        date: now,
        startTime: now,
        endTime: now,
        score: correctAnswerCount,
        totalQuestions: actualAnswerCount,
        totalPoints: Math.round(possibleScore),
        earnedPoints: Number(earnedScore.toFixed(2)),
        timeTaken,
        percentage: computedPercentage,
        passed: typeof passed === 'boolean' ? passed : computedPercentage >= 70,
        answers: enrichedAnswers,
        proctoring
      });
      await testResult.save();
    }

    // Create activity entry
    const activity = new Activity({
      student: studentId,
      type: 'test_completed',
      description: `Completed ${testName}`,
      metadata: { score: testResult.percentage, proctoring }
    });
    await activity.save();

    res.json({ message: 'Test submitted successfully', testResult });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Get distinct clientNeeds from questions (legacy alias; route removed)
// @route   GET /api/student/categories  [deprecated — use /api/student/client-needs instead]
// @access  Private
const getCategories = async (req, res) => {
  try {
    const clientNeeds = await Question.distinct('clientNeed');
    res.json(clientNeeds.filter(Boolean));
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

// getSubcategoryCounts endpoint has been REMOVED.
// Single-field clientNeed model has no subcategories — use getClientNeedsCounts instead.

// @desc    Generate a custom test based on selected clientNeeds (flat 15 NCLEX categories)
// @route   POST /api/student/generate-test
// @access  Private
const generateTest = async (req, res) => {
  try {
    const { subcategories, selections, questionCount, timed, tutorMode, filterMode, clientNeedsSelections, clientNeeds, categories, includeTraditional, includeNextGen, difficulty, questionTypeFilter, examMode } = req.body;

    // Assessment mode now uses the CAT engine (routed via /api/student/cat/start)
    // This static path is no longer used for assessments.
    if (req.body.testType === 'assessment') {
      return res.status(400).json({
        message: 'Assessments now use the adaptive CAT engine. Please use the CAT session endpoint.'
      });
    }

    // Load the student's program so we filter the question pool by RN/PN.
    // PN students should never see RN questions and vice versa.
    const studentDoc = await User.findById(req.user.id).select('program').lean();
    const studentProgram = studentDoc?.program || 'NCLEX-RN';

    let query = { programType: studentProgram };

    // ── Resolve selected subject categories (13 NCLEX subject areas) ──
    // New: `categories` is an array of strings (each one of the 13 subject categories).
    const { normalizeCategory } = require('../constants/clientNeeds');
    const resolvedCategories = [];
    if (Array.isArray(categories)) {
      for (const c of categories) {
        const normalized = normalizeCategory(c);
        if (normalized) resolvedCategories.push(normalized);
      }
    }

    // ── Normalize clientNeeds selection (flat list of 15 NCLEX categories) ──
    // New canonical contract: `clientNeeds` is an array of strings (each one of the 15).
    // Backward-compat bridges for older frontends:
    //   - `clientNeedsSelections` was an array of {clientNeed, clientNeedSubcategory}
    //     — take item.clientNeed (and fall back to item.clientNeedSubcategory if that's
    //        actually one of the 15 canonical names).
    //   - `subcategories` (legacy) was an array of {category, subcategory} pairs — map via
    //     normalizeClientNeed(subcategory) || normalizeClientNeed(category).
    //   - `selections` (legacy) was an array of {category, subcategory} pairs — same mapping.
    const normalizeLegacySelection = (item) => {
      if (!item) return null;
      if (typeof item === 'string') return normalizeClientNeed(item);
      const tryVals = [item.clientNeed, item.clientNeedSubcategory, item.subcategory, item.category];
      for (const v of tryVals) {
        if (!v) continue;
        const cn = normalizeClientNeed(v);
        if (cn) return cn;
      }
      return null;
    };

    const resolvedClientNeeds = [];
    if (Array.isArray(clientNeeds)) {
      for (const cn of clientNeeds) {
        const normalized = normalizeClientNeed(cn);
        if (normalized) resolvedClientNeeds.push(normalized);
      }
    }
    // Bridge from legacy clientNeedsSelections
    if (resolvedClientNeeds.length === 0 && Array.isArray(clientNeedsSelections) && clientNeedsSelections.length > 0) {
      for (const item of clientNeedsSelections) {
        const normalized = normalizeLegacySelection(item);
        if (normalized) resolvedClientNeeds.push(normalized);
      }
    }
    // Bridge from legacy `selections` array
    if (resolvedClientNeeds.length === 0 && Array.isArray(selections) && selections.length > 0) {
      for (const item of selections) {
        const normalized = normalizeLegacySelection(item);
        if (normalized) resolvedClientNeeds.push(normalized);
      }
    }
    // Bridge from legacy `subcategories` array (array of strings OR array of objects)
    if (resolvedClientNeeds.length === 0 && Array.isArray(subcategories) && subcategories.length > 0) {
      for (const item of subcategories) {
        const normalized = normalizeLegacySelection(item);
        if (normalized) resolvedClientNeeds.push(normalized);
      }
    }

    // ── Build the query: subject categories AND/OR client needs ──
    // If both are provided, we use $and to require both filters (intersection).
    // If only one is provided, we use that one.
    // If neither is provided, we reject the request.
    const hasCategories = resolvedCategories.length > 0;
    const hasClientNeeds = resolvedClientNeeds.length > 0;

    if (hasCategories && hasClientNeeds) {
      // Both filters active — intersection
      query.$and = [
        { category: { $in: resolvedCategories } },
        { clientNeed: { $in: resolvedClientNeeds } }
      ];
    } else if (hasCategories) {
      query.category = { $in: resolvedCategories };
    } else if (hasClientNeeds) {
      query.clientNeed = { $in: resolvedClientNeeds };
    } else {
      return res.status(400).json({ message: 'Select at least one category or clientNeed' });
    }

    // For case study mode: fetch ALL case-study type questions regardless of clientNeed
    // Admin creates case studies under various clientNeeds, so we must not filter
    // Still keep the programType filter so PN students only see PN case studies.
    if (req.body.testType === 'caseStudy') {
      query = { type: 'case-study', programType: studentProgram };
    }

    // Filter by question type (Traditional vs Next Gen via isNextGen flag)
    if (includeTraditional === true && includeNextGen === false) {
      query.isNextGen = { $ne: true };
    } else if (includeTraditional === false && includeNextGen === true) {
      query.isNextGen = true;
    }
    // If both are true or both are false, don't filter by isNextGen

    // ─── Exam mode filter: classic = non-case-study, ngn = case-study, mixed = no filter ───
    if (examMode === 'classic') {
      query.type = { $ne: 'case-study' };
    } else if (examMode === 'ngn') {
      query.type = 'case-study';
    }
    // 'mixed' → no filter on type from exam mode

    // ─── Question type filter (multi-select array): sata, unfolding, standalone ───
    // When empty array → no filter (all types). When has items → filter by those types.
    if (Array.isArray(questionTypeFilter) && questionTypeFilter.length > 0) {
      const typeConditions = [];
      if (questionTypeFilter.includes('sata')) {
        typeConditions.push({ type: 'sata' });
      }
      if (questionTypeFilter.includes('unfolding')) {
        // Unfolding = layered case studies (multiple questions per case)
        typeConditions.push({ type: 'case-study', caseStudyType: 'layered', $expr: { $gt: [{ $size: { $ifNull: ['$questions', []] } }, 1] } });
      }
      if (questionTypeFilter.includes('standalone')) {
        // Standalone = only trend and bowtie (single-question case studies)
        typeConditions.push({ type: 'case-study', caseStudyType: { $in: ['bowtie', 'trend'] } });
      }
      if (typeConditions.length > 0) {
        // If exam mode already set a type constraint, we intersect with question type filter
        // via $and to combine both filters
        if (query.type) {
          // exam mode already set query.type — need to merge
          // e.g. classic + sata: type must NOT be case-study AND must be sata → just sata
          // e.g. ngn + unfolding: type must be case-study AND unfolding case-study
          query.$and = [{ ...query }];
          query.$and.push({ $or: typeConditions });
        } else {
          query.$or = typeConditions;
        }
      }
    }

    // Filter by difficulty (e.g., for Assessment mode which uses 'hard')
    if (difficulty) {
      query.difficulty = difficulty;
    }

    const matchingCount = await Question.countDocuments(query);
    if (matchingCount < questionCount) {
        return res.status(400).json({
        message: `Only ${matchingCount} questions match your selected categories/subcategories.`
      });
    }

    const questions = await Question.aggregate([
      { $match: query },
      { $sample: { size: questionCount } }
    ]);

    const formattedQuestions = questions.map((q) => ({
      _id: q._id,
      type: q.type,
      questionText: q.questionText,
      questionImageUrl: q.questionImageUrl,
      options: q.options,
      rationaleImageUrl: q.rationaleImageUrl,
      hotspotImageUrl: q.hotspotImageUrl,
      hotspotTargets: q.hotspotTargets,
      clozeTemplate: q.clozeTemplate,
      clozeBlanks: q.clozeBlanks,
      clientNeed: q.clientNeed,
      isNextGen: q.isNextGen,
      ...(q.type === 'case-study'
        ? {
            scenario: q.scenario,
            sections: Array.isArray(q.sections) ? q.sections : [],
            questions: Array.isArray(q.questions) ? q.questions : []
          }
        : {}),
      // Always include correctAnswer so the client can evaluate answers at submit time.
      // Rationale is only shown in tutor mode or during review.
      ...(tutorMode ? { rationale: q.rationale } : {}),
      correctAnswer: q.correctAnswer
    }));

    res.json({
      questions: formattedQuestions,
      settings: { timed, tutorMode, totalQuestions: questionCount }
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Get all available (prepared) tests for student
// @route   GET /api/student/available-tests
// @access  Private
const getAvailableTests = async (req, res) => {
  try {
    const studentId = req.user.id;
    // Filter out tests created BEFORE this student signed up — otherwise every
    // test assigned to "all" (regardless of when it was created) shows up for
    // every new student, which is unfair because the new student wasn't
    // enrolled when the test was given. We use `subscriptionStartDate` if
    // present, otherwise fall back to `createdAt`. Either way, the test's
    // `createdAt` must be >= the student's start date to be visible.
    // Also filter by programType — PN students only see PN tests, RN only RN.
    const student = await User.findById(studentId).select('subscriptionStartDate createdAt program').lean();
    const studentStartDate = student
      ? (student.subscriptionStartDate || student.createdAt || new Date(0))
      : new Date(0);
    const studentProgram = student?.program || 'NCLEX-RN';

    const tests = await Test.find({
      isActive: true,
      programType: studentProgram,
      createdAt: { $gte: studentStartDate },
      $or: [
        { assignmentType: 'all' },
        { assignmentType: 'individual', assignedStudents: studentId }
      ]
    }).select('title description category programType questions duration passingScore assignmentType proctored maxAttempts createdAt');
    
    // Count attempts per test for this student
    const TestResult = require('../models/testResult');
    const attemptCounts = {};
    if (tests.length > 0) {
      const testIds = tests.map(t => t._id);
      const results = await TestResult.aggregate([
        { $match: { student: new mongoose.Types.ObjectId(studentId), testId: { $in: testIds } } },
        { $group: { _id: '$testId', count: { $sum: 1 } } }
      ]);
      for (const r of results) {
        attemptCounts[String(r._id)] = r.count;
      }
    }
    
    const formatted = tests.map(test => {
      const attemptsUsed = attemptCounts[String(test._id)] || 0;
      const maxAttempts = test.maxAttempts || 0; // 0 = unlimited
      const attemptsRemaining = maxAttempts > 0 ? Math.max(0, maxAttempts - attemptsUsed) : -1; // -1 = unlimited
      const exhausted = maxAttempts > 0 && attemptsUsed >= maxAttempts;
      
      return {
        _id: test._id,
        title: test.title,
        description: test.description,
        category: test.category,
        questionCount: test.questions.length,
        duration: test.duration,
        passingScore: test.passingScore,
        proctored: Boolean(test.proctored),
        maxAttempts,
        attemptsUsed,
        attemptsRemaining,
        exhausted,
        createdAt: test.createdAt
      };
    });

    // Filter OUT exhausted tests — they disappear from the list entirely.
    // All previous results still remain in the student's history (Previous Tests).
    const visible = formatted.filter(t => !t.exhausted);
    res.json({ tests: visible });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Get a single prepared test by ID, with full question details
// @route   GET /api/student/test/:id
// @access  Private
const getPreparedTest = async (req, res) => {
  try {
    const test = await Test.findById(req.params.id).populate('questions');
    if (!test) {
      return res.status(404).json({ message: 'Test not found' });
    }
    const studentId = String(req.user.id);
    // Same date filter as getAvailableTests — if the test was created BEFORE
    // this student signed up, deny access even if assignmentType === 'all'.
    const student = await User.findById(req.user.id).select('subscriptionStartDate createdAt program').lean();
    const studentStartDate = student
      ? (student.subscriptionStartDate || student.createdAt || new Date(0))
      : new Date(0);
    if (test.createdAt && new Date(test.createdAt) < new Date(studentStartDate)) {
      return res.status(403).json({ message: 'This test was created before your account was created.' });
    }
    // Enforce programType — PN students can't access RN tests and vice versa
    const studentProgram = student?.program || 'NCLEX-RN';
    const testProgram = test.programType || 'NCLEX-RN';
    if (testProgram !== studentProgram) {
      return res.status(403).json({
        message: `This test is for ${testProgram} students only. Your program is ${studentProgram}.`
      });
    }
    const isAllowed =
      test.assignmentType === 'all' ||
      (test.assignmentType === 'individual' &&
        Array.isArray(test.assignedStudents) &&
        test.assignedStudents.some((id) => String(id) === studentId));

    if (!isAllowed) {
      return res.status(403).json({ message: 'You are not assigned to this test' });
    }

    // Enforce max attempts — block if student has exhausted all attempts
    const maxAttempts = test.maxAttempts || 0;
    if (maxAttempts > 0) {
      const attemptsUsed = await TestResult.countDocuments({
        student: req.user.id,
        testId: test._id
      });
      if (attemptsUsed >= maxAttempts) {
        return res.status(403).json({
          message: `You have used all ${maxAttempts} allowed attempts for this test. Results remain in your history.`
        });
      }
    }

    res.json(test);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

// Helper function to format time ago
const formatTimeAgo = (date) => {
  const now = new Date();
  const diffMs = now - new Date(date);
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMins / 60);
  const diffDays = Math.floor(diffHours / 24);

  if (diffMins < 60) return `${diffMins} minute${diffMins !== 1 ? 's' : ''} ago`;
  if (diffHours < 24) return `${diffHours} hour${diffHours !== 1 ? 's' : ''} ago`;
  return `${diffDays} day${diffDays !== 1 ? 's' : ''} ago`;
};

/**
 * Shared helper: count questions by type (subjects vs client needs).
 * Used by both getDashboardStats and getQuestionStatusCounts so numbers
 * are ALWAYS consistent across the app.
 *
 * @param {string} [programType] — 'NCLEX-RN' or 'NCLEX-PN'. If provided,
 *   only count questions for that program. If omitted, count all (legacy).
 */
const countQuestionBank = async (programType) => {
  const query = { isDraft: { $ne: true } };
  if (programType) {
    query.programType = programType;
  }
  const allQuestions = await Question.find(
    query,
    '_id clientNeed type programType'
  ).lean();

  const clientNeedIds = new Set();

  // Count case studies from the CaseStudy collection directly
  // (CaseStudy model doesn't have programType yet — count all active ones.
  //  If/when CaseStudy gets programType, add the filter here too.)
  const caseStudyCount = await CaseStudy.countDocuments({ isActive: true });

  for (const q of allQuestions) {
    const qId = String(q._id);

    // Skip case-study type (counted separately above)
    if (q.type === 'case-study') {
      continue;
    }

    // Single clientNeed field — count if it's a valid canonical value
    if (q.clientNeed && isValidClientNeed(q.clientNeed)) {
      clientNeedIds.add(qId);
    }
  }

  return {
    clientNeedCount: clientNeedIds.size,
    caseStudyCount: caseStudyCount,
    total: clientNeedIds.size + caseStudyCount
  };
};

// @desc    Get student dashboard stats
// @route   GET /api/student/dashboard/stats
// @access  Private
const getDashboardStats = async (req, res) => {
  try {
    const studentId = req.user.id;
    const user = await User.findById(studentId).select('seenQuestions program');
    const studentProgram = user?.program || 'NCLEX-RN'; // safe default
    const testResults = await TestResult.find({ student: studentId, status: 'completed' }).select('percentage');

    // Use the SAME counting as getQuestionStatusCounts (excludes drafts)
    // Filter by student's program so PN students see PN counts, RN see RN counts.
    const bankCounts = await countQuestionBank(studentProgram);
    const totalQuestionBank = bankCounts.total;

    const totalTests = testResults.length;
    const avgScore = totalTests
      ? Math.round((testResults.reduce((sum, item) => sum + Number(item.percentage || 0), 0) / totalTests) * 10) / 10
      : 0;
    const bestScore = totalTests
      ? Math.max(...testResults.map((item) => Number(item.percentage || 0)))
      : 0;
    const attemptedQuestions = Array.isArray(user?.seenQuestions) ? user.seenQuestions.length : 0;

    res.json({ totalTests, avgScore, bestScore, totalQuestionBank, attemptedQuestions });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Get recent test results for student
// @route   GET /api/student/recent-tests
// @access  Private
const getRecentTests = async (req, res) => {
  try {
    const studentId = req.user.id;
    const recentTests = await TestResult.find({ student: studentId })
      .sort({ date: -1 })
      .limit(5)
      .select('testName date timeTaken percentage');
    res.json(recentTests);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Get recent activity for student
// @route   GET /api/student/activity
// @access  Private
const getRecentActivity = async (req, res) => {
  try {
    const studentId = req.user.id;
    const activities = await Activity.find({ student: studentId })
      .sort({ createdAt: -1 })
      .limit(10);

    const formatted = activities.map(act => {
      let icon = 'bell';
      let detail = '';
      const isNotification = act.type === 'notification' || act.metadata?.isNotification === true;
      switch (act.type) {
        case 'test_completed':
        case 'test':
          icon = 'question-circle';
          detail = `Score: ${act.metadata?.score || 0}%`;
          break;
        case 'video_watched':
        case 'video':
          icon = 'video';
          detail = act.metadata?.videoTitle || '';
          break;
        case 'progress_updated':
        case 'progress':
          icon = 'chart-line';
          detail = act.metadata?.improvement || '+5% improvement';
          break;
        case 'achievement':
          icon = isNotification ? 'bell' : 'award';
          detail = isNotification
            ? (act.metadata?.message || act.detail || '')
            : (act.metadata?.achievementName || '');
          break;
        case 'notification':
          icon = 'bell';
          detail = act.metadata?.message || act.detail || '';
          break;
      }
      return {
        id: String(act._id),
        type: isNotification ? 'notification' : act.type,
        rawType: act.type,
        isNotification,
        icon,
        text: act.description || act.text || 'Notification',
        time: formatTimeAgo(act.createdAt),
        detail: detail || act.detail || '',
        createdAt: act.createdAt
      };
    });

    res.json(formatted);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Get all incorrect questions for student
// @route   GET /api/student/incorrect-questions
// @access  Private
const getIncorrectQuestions = async (req, res) => {
  try {
    const studentId = req.user.id;
    const user = await User.findById(studentId)
      .populate('incorrectQuestions.questionId');
    
    if (!user || !user.incorrectQuestions) {
      return res.json([]);
    }
    
    const questions = user.incorrectQuestions
      .filter(item => item && item.questionId) // Filter out null/missing questions
      .map(item => ({
        _id: item.questionId._id,
        questionText: item.questionId.questionText,
        clientNeed: item.questionId.clientNeed,
        type: item.questionId.type,
        options: item.questionId.options,
        correctAnswer: item.questionId.correctAnswer,
        rationale: item.questionId.rationale,
        attemptCount: item.attemptCount || 1,
        lastAttempted: item.lastAttempted
      }));
    
    res.json(questions);
  } catch (error) {
    console.error('Error fetching incorrect questions:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Redo an incorrect question
// @route   POST /api/student/redo-question
// @access  Private
const redoQuestion = async (req, res) => {
  try {
    const { questionId, answer } = req.body;
    const studentId = req.user.id;
    
    const question = await Question.findById(questionId);
    if (!question) {
      return res.status(404).json({ message: 'Question not found' });
    }
    
    // Normalize both answers for comparison (handles "2" vs "B", "b" vs "B", etc.)
    const normalizeAnswer = (val) => {
      if (val === null || val === undefined) return '';
      const str = String(val).trim().toUpperCase();
      if (/^[A-Z]$/.test(str)) return str;
      const numMatch = str.match(/^(\d+)$/);
      if (numMatch) {
        const num = parseInt(numMatch[1], 10);
        if (num >= 1 && num <= 26) return String.fromCharCode(64 + num);
      }
      return str;
    };
    const normalizedUser = normalizeAnswer(answer);
    const normalizedCorrect = normalizeAnswer(question.correctAnswer);
    const isCorrect = normalizedUser === normalizedCorrect && normalizedUser !== '';
    
    if (isCorrect) {
      // Redo flow: question was previously incorrect (by definition). On correct
      // re-attempt, remove from incorrectQuestions AND add to correctOnReattemptQuestions.
      await User.findByIdAndUpdate(studentId, {
        $pull: { incorrectQuestions: { questionId } },
        $addToSet: { correctOnReattemptQuestions: questionId }
      });
      res.json({ message: 'Correct!' });
    } else {
      // Wrong again: keep in incorrectQuestions (increment count), remove from
      // correctOnReattemptQuestions if present (no longer "correct on reattempt").
      await User.findByIdAndUpdate(studentId, {
        $pull: { correctOnReattemptQuestions: questionId }
      });
      await User.findOneAndUpdate(
        { _id: studentId, 'incorrectQuestions.questionId': questionId },
        { 
          $inc: { 'incorrectQuestions.$.attemptCount': 1 },
          $set: { 'incorrectQuestions.$.lastAttempted': new Date() }
        }
      );
      res.status(400).json({ message: 'Incorrect. Try again.' });
    }
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Get student's test history
// @route   GET /api/student/test-history
// @access  Private
const getTestHistory = async (req, res) => {
  try {
    const studentId = req.user.id;
    const tests = await TestResult.find({ student: studentId })
      .sort({ date: -1 })
      .select('testName date score totalQuestions timeTaken percentage passed status testType');
    res.json(tests);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Get a single test result with full details (including questions/answers)
// @route   GET /api/student/test-result/:id
// @access  Private
const getTestResult = async (req, res) => {
  try {
    const testResult = await TestResult.findById(req.params.id);
    if (!testResult) {
      return res.status(404).json({ message: 'Test result not found' });
    }
    if (testResult.student.toString() !== req.user.id) {
      return res.status(403).json({ message: 'Unauthorized' });
    }
    res.json(testResult);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Get all study materials for students
// @route   GET /api/student/study-materials
// @access  Private
const getStudyMaterials = async (req, res) => {
  try {
    const materials = await StudyMaterial.find({ isActive: true })
      .sort({ createdAt: -1 })
      .select('title description category fileUrl backupUrl fileType icon');
    res.json(materials);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Proxy download for study material files (avoids CORS issues with Cloudinary)
// @route   GET /api/student/download-material
// @access  Private
const downloadMaterial = async (req, res) => {
  try {
    const { url, title, fileType, backupUrl } = req.query;
    if (!url) {
      return res.status(400).json({ message: 'No file URL provided' });
    }

    // Resolve relative URLs to absolute URLs using the server's own origin.
    // Node.js fetch() requires absolute URLs; relative paths like /api/uploads/file.pdf
    // will throw "Invalid URL" without this resolution.
    let absoluteUrl;
    try {
      const parsed = new URL(url, `${req.protocol}://${req.get('host')}`);
      absoluteUrl = parsed.href;
    } catch (urlError) {
      console.error('Download: invalid URL:', url, urlError.message);
      return res.status(400).json({ message: 'Invalid file URL stored for this material. Please contact support.' });
    }

    console.log('Download proxy:', absoluteUrl);

    // Skip proxy for /api/images/* URLs — let the client fetch them directly
    // These are served from MongoDB and don't need a proxy
    if (absoluteUrl.includes('/api/images/')) {
      console.log('Download: redirecting client to direct MongoDB URL:', absoluteUrl);
      return res.json({ redirect: absoluteUrl });
    }

    // Fetch the file from the source (Cloudinary, local, etc.)
    let response = await fetch(absoluteUrl, {
      redirect: 'follow',
      headers: {
        'User-Agent': 'NclexKeys-DownloadProxy/1.0',
      },
    });

    // If primary URL fails with 404, try the MongoDB backup URL
    if (!response.ok && response.status === 404 && backupUrl) {
      console.log('Download: primary URL returned 404, trying backup URL:', backupUrl);
      try {
        const backupAbsolute = new URL(backupUrl, `${req.protocol}://${req.get('host')}`);
        response = await fetch(backupAbsolute.href, {
          redirect: 'follow',
          headers: { 'User-Agent': 'NclexKeys-DownloadProxy/1.0' },
        });
        if (response.ok) {
          console.log('Download: backup URL succeeded:', backupAbsolute.href);
        }
      } catch (backupErr) {
        console.error('Download: backup URL also failed:', backupErr.message);
      }
    }

    if (!response.ok) {
      console.error('Download: source returned', response.status, response.statusText, 'for', absoluteUrl);
      // Provide user-friendly error messages based on status code
      if (response.status === 404) {
        return res.status(404).json({ 
          message: 'This file is no longer available. It may have been moved or deleted during a server update. Please contact support to get this material re-uploaded.',
          code: 'FILE_NOT_FOUND'
        });
      }
      return res.status(response.status).json({ 
        message: `Could not download the file (HTTP ${response.status}). Please try again later.`,
        code: 'FETCH_FAILED'
      });
    }

    const contentType = response.headers.get('content-type') || 'application/octet-stream';
    const buffer = await response.arrayBuffer();

    if (buffer.byteLength === 0) {
      console.error('Download: empty file received from', absoluteUrl);
      return res.status(502).json({ message: 'The downloaded file is empty. Please contact support.' });
    }

    const ext = fileType || getExtFromUrl(absoluteUrl) || 'pdf';
    const fileName = `${(title || 'study-material').replace(/[^a-zA-Z0-9-_ ]/g, '_')}.${ext}`;

    res.setHeader('Content-Type', contentType);
    res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);
    res.setHeader('Content-Length', buffer.byteLength);
    res.setHeader('Cache-Control', 'no-cache');

    return res.send(Buffer.from(buffer));
  } catch (error) {
    console.error('Download proxy error:', error.message || error);
    res.status(500).json({ message: 'Failed to download material. Please try again later.' });
  }
};

// Helper: extract file extension from URL path
const getExtFromUrl = (urlString) => {
  try {
    const pathname = new URL(urlString).pathname;
    const match = pathname.match(/\.(\w{2,5})$/);
    return match ? match[1].toLowerCase() : null;
  } catch {
    return null;
  }
};

// @desc    Get student performance data (trends and weak areas)
// @route   GET /api/student/performance
// @access  Private
const getPerformanceData = async (req, res) => {
  try {
    const studentId = req.user.id;

    const testResults = await TestResult.find({ student: studentId, status: 'completed' })
      .sort({ date: 1 })
      .select('date percentage answers score totalQuestions');

    // Score trend (last 10 tests)
    const trend = testResults.slice(-10).map(t => ({
      date: t.date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
      score: t.percentage
    }));

    // Aggregate weak areas by clientNeed (with fallback to legacy answer.category for old snapshots)
    const clientNeedStats = {};

    // Question statistics
    let totalQuestions = 0;
    let usedQuestions = 0;
    let totalCorrect = 0;
    let totalIncorrect = 0;
    let totalOmitted = 0;
    let totalCorrectOnReattempt = 0;

    testResults.forEach(result => {
      if (result.answers && Array.isArray(result.answers)) {
        result.answers.forEach(answer => {
          // Count questions
          totalQuestions += 1;
          usedQuestions += 1;

          const isAnswered = answer.userAnswer !== null &&
                            answer.userAnswer !== undefined &&
                            answer.userAnswer !== '' &&
                            !(Array.isArray(answer.userAnswer) && answer.userAnswer.length === 0);

          if (!isAnswered) {
            totalOmitted += 1;
          } else if (answer.isCorrect === true) {
            totalCorrect += 1;
          } else {
            // Includes 'partial' and false — partial counts as incorrect (per user spec)
            totalIncorrect += 1;
          }

          // ClientNeed stats — prefer clientNeed, fall back to legacy answer.category
          const bucket = answer.clientNeed || answer.category || 'Unknown';

          if (!clientNeedStats[bucket]) {
            clientNeedStats[bucket] = { total: 0, correct: 0 };
          }
          clientNeedStats[bucket].total += 1;
          if (answer.isCorrect === true) {
            clientNeedStats[bucket].correct += 1;
          }
        });
      }
    });

    const weakAreas = Object.entries(clientNeedStats).map(([clientNeed, stats]) => ({
      clientNeed,
      accuracy: stats.total > 0 ? Math.round((stats.correct / stats.total) * 100) : 0
    })).sort((a, b) => a.accuracy - b.accuracy);

    res.json({
      trend,
      weakAreas: weakAreas.length > 0 ? weakAreas : [
        { clientNeed: 'No data yet', accuracy: 0 }
      ],
      stats: {
        totalTests: testResults.length,
        averageScore: testResults.length > 0
          ? Math.round(testResults.reduce((sum, t) => sum + t.percentage, 0) / testResults.length)
          : 0,
        bestScore: testResults.length > 0
          ? Math.max(...testResults.map(t => t.percentage))
          : 0
      },
      questionStats: {
        totalQuestions,
        usedQuestions,
        unusedQuestions: 0, // This would require tracking all available questions
        totalCorrect,
        totalIncorrect,
        totalOmitted,
        totalCorrectOnReattempt
      }
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Get student profile
// @route   GET /api/student/profile
// @access  Private
const getProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select('-password');
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    res.json(user);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Update student profile
// @route   PUT /api/student/profile
// @access  Private
const updateProfile = async (req, res) => {
  try {
    const { name, phone, program, examDate } = req.body;
    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    if (name !== undefined) user.name = name;
    if (phone !== undefined) user.phone = phone;
    if (program !== undefined) user.program = program;
    if (examDate !== undefined) user.examDate = examDate || null;

    await user.save();
    const updated = await User.findById(req.user.id).select('-password');
    res.json(updated);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Change student password
// @route   POST /api/student/change-password
// @access  Private
const changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    if (!currentPassword || !newPassword) {
      return res.status(400).json({ message: 'Current and new password are required' });
    }

    const isMatch = await user.comparePassword(currentPassword);
    if (!isMatch) {
      return res.status(400).json({ message: 'Current password is incorrect' });
    }

    user.password = newPassword;
    await user.save();

    res.json({ message: 'Password changed successfully' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Get tests assigned to student
// @route   GET /api/student/assigned-tests
// @access  Private
const getAssignedTests = async (req, res) => {
  try {
    const studentId = req.user.id;
    // Same date filter as getAvailableTests: hide tests created before this
    // student signed up so new students don't see old "all"-assigned tests.
    // Also filter by programType so PN students only see PN tests.
    const student = await User.findById(studentId).select('subscriptionStartDate createdAt program').lean();
    const studentStartDate = student
      ? (student.subscriptionStartDate || student.createdAt || new Date(0))
      : new Date(0);
    const studentProgram = student?.program || 'NCLEX-RN';

    const tests = await Test.find({
      isActive: true,
      programType: studentProgram,
      createdAt: { $gte: studentStartDate },
      $or: [
        { assignmentType: 'all' },
        { assignmentType: 'individual', assignedStudents: studentId }
      ]
    }).select('title description category programType questions duration passingScore');

    res.json(tests);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

// server/controllers/studentController.js - Add CAT endpoints

const CATEngine = require('../services/catEngine');

const normalizeCATValue = (value) => {
  if (value === null || value === undefined) return '';
  if (typeof value === 'string') return value.trim().toLowerCase();
  if (typeof value === 'number' || typeof value === 'boolean') return String(value);
  return value;
};

// Resolve value to letter for CAT (handles text-based correctAnswers)
const resolveCATToLetter = (val, options) => {
  const s = String(val ?? '').trim();
  if (!s) return null;
  const upper = s.toUpperCase();
  if (/^[A-Z]$/.test(upper)) return upper;
  const num = parseInt(s, 10);
  if (num >= 1 && num <= 26 && String(num) === s) return String.fromCharCode(64 + num);
  if (Array.isArray(options)) {
    const lower = s.toLowerCase();
    for (let i = 0; i < options.length; i++) {
      if (options[i] && String(options[i]).trim().toLowerCase() === lower) {
        return String.fromCharCode(65 + i);
      }
    }
    for (let i = 0; i < options.length; i++) {
      if (options[i]) {
        const optLower = String(options[i]).toLowerCase();
        if (optLower.includes(lower) || lower.includes(optLower)) {
          return String.fromCharCode(65 + i);
        }
      }
    }
  }
  return upper.length === 1 && /[A-Z]/.test(upper) ? upper : null;
};

const evaluateCATAnswer = (question, answer, scoringConfig = {}) => {
  if (!question) return { isCorrect: false, earnedMarks: 0, totalMarks: 1 };
  const expected = question.correctAnswer;
  const opts = question.options || [];
  const sataMode = scoringConfig.sataScoringMode || 'partial_negative';
  const clozePartial = scoringConfig.clozePartialScoring !== false;

  // ── SATA: Scoring respects configured mode ──
  if (question.type === 'sata') {
    // Parse comma-separated ("A,C,E") and concatenated ("ACE") formats
    const parseToArray = (val) => {
      if (Array.isArray(val)) return val;
      const s = String(val ?? '').trim();
      if (!s) return [];
      if (s.includes(',')) return s.split(',').map(v => v.trim()).filter(Boolean);
      if (/^[A-Za-z]+$/.test(s) && s.length <= 26) {
        return s.toUpperCase().split('').filter(c => /[A-Z]/.test(c));
      }
      return [s];
    };
    const expectedArr = parseToArray(expected);
    const answerArr = Array.isArray(answer) ? answer : parseToArray(answer);

    const correctSet = new Set(
      expectedArr
        .map(v => resolveCATToLetter(v, opts) || normalizeCATValue(v))
        .filter(Boolean)
        .map(v => String(v).toUpperCase())
    );
    const answerSet = new Set(
      answerArr
        .map(v => resolveCATToLetter(v, opts) || normalizeCATValue(v))
        .filter(Boolean)
        .map(v => String(v).toUpperCase())
    );

    let correctPicked = 0;
    let wrongPicked = 0;
    for (const a of answerSet) {
      if (correctSet.has(a)) correctPicked++;
      else wrongPicked++;
    }

    // Per-option scoring: each correct option = 1 point
    const totalMarks = correctSet.size || 1;
    let earnedMarks;

    if (sataMode === 'all_or_nothing') {
      // Must pick ALL correct and NO wrong — all or nothing on total points
      earnedMarks = (correctPicked === totalMarks && wrongPicked === 0) ? totalMarks : 0;
    } else if (sataMode === 'partial_only') {
      // No penalty for wrong: each correct = 1 point
      earnedMarks = correctPicked;
    } else {
      // partial_negative (default): max(0, correct - wrong)
      earnedMarks = Math.max(0, correctPicked - wrongPicked);
    }

    const isCorrect = earnedMarks >= totalMarks ? true : false; // partial counts as incorrect (per user spec)
    return { isCorrect, earnedMarks, totalMarks };
  }

  // ── Highlight: phrase-based multi-select with containment tolerance ──
  if (question.type === 'highlight') {
    return evaluateHighlightAnswer(answer, expected);
  }

  // ── Array answers (non-SATA) ──
  if (Array.isArray(expected) || Array.isArray(answer)) {
    const expectedArr = Array.isArray(expected) ? expected : [expected];
    const answerArr = Array.isArray(answer) ? answer : [answer];
    const a = expectedArr.map(normalizeCATValue).sort();
    const b = answerArr.map(normalizeCATValue).sort();
    const match = JSON.stringify(a) === JSON.stringify(b);
    return { isCorrect: match, earnedMarks: match ? 1 : 0, totalMarks: 1 };
  }

  // ── Object answers (cloze, bowtie, etc.) ──
  // Cloze-dropdown: partial scoring when enabled (score each blank individually)
  if (typeof expected === 'object' || typeof answer === 'object') {
    if (question.type === 'cloze-dropdown' && clozePartial && expected && typeof expected === 'object' && answer && typeof answer === 'object') {
      const keys = Object.keys(expected);
      if (keys.length > 0) {
        let correct = 0;
        let wrong = 0;
        for (const key of keys) {
          const exp = String(expected[key] || '').trim().toLowerCase();
          const usr = String(answer[key] || '').trim().toLowerCase();
          if (exp === usr) correct++;
          else if (usr !== '') wrong++;
        }
        // Partial + negative: max(0, correct - wrong) / total
        const earnedMarks = Math.max(0, correct - wrong) / keys.length;
        const isCorrect = earnedMarks >= 1 ? true : false; // partial counts as incorrect (per user spec)
        return { isCorrect, earnedMarks, totalMarks: 1 };
      }
    }
    const match = JSON.stringify(expected) === JSON.stringify(answer);
    return { isCorrect: match, earnedMarks: match ? 1 : 0, totalMarks: 1 };
  }

  // ── MCQ / fill-blank / highlight / hotspot: 1 answer = 1 point ──
  const normExpected = normalizeCATValue(expected);
  const normAnswer = normalizeCATValue(answer);
  let match = normExpected === normAnswer;
  if (!match) {
    const letterA = resolveCATToLetter(expected, opts);
    const letterB = resolveCATToLetter(answer, opts);
    if (letterA && letterB) match = letterA === letterB;
  }
  return { isCorrect: match, earnedMarks: match ? 1 : 0, totalMarks: 1 };
};

// Backward-compatible alias (returns boolean for CAT engine IRT)
const isCATAnswerCorrect = (question, answer, scoringConfig) => {
  return evaluateCATAnswer(question, answer, scoringConfig).isCorrect === true;
};

// ── Helper: get weak clientNeeds for a student (for assessment pool building) ──
// Exported under the legacy name `getWeakCategories` for backward compat with routes.
const getWeakCategories = async (studentId) => {
  const pastResults = await TestResult.find({
    student: studentId,
    testType: { $in: ['practice', 'assessment', 'cat'] },
    status: 'completed'
  }).select('answers');

  const clientNeedStats = {};
  pastResults.forEach(result => {
    if (result.answers && Array.isArray(result.answers)) {
      result.answers.forEach(answer => {
        const bucket = answer.clientNeed || answer.category || 'Unknown';
        if (!clientNeedStats[bucket]) clientNeedStats[bucket] = { total: 0, correct: 0 };
        clientNeedStats[bucket].total += 1;
        if (answer.isCorrect === true) clientNeedStats[bucket].correct += 1;
      });
    }
  });

  const weak = new Set();
  Object.entries(clientNeedStats).forEach(([clientNeed, stats]) => {
    const accuracy = stats.total > 0 ? (stats.correct / stats.total) : 0.5;
    if (accuracy < 0.7) weak.add(clientNeed);
  });
  return weak;
};

// ── Helper: get strong clientNeeds for a student ──
// Exported under the legacy name `getStrongCategories` for backward compat with routes.
const getStrongCategories = async (studentId) => {
  const pastResults = await TestResult.find({
    student: studentId,
    testType: { $in: ['practice', 'assessment', 'cat'] },
    status: 'completed'
  }).select('answers');

  const clientNeedStats = {};
  pastResults.forEach(result => {
    if (result.answers && Array.isArray(result.answers)) {
      result.answers.forEach(answer => {
        const bucket = answer.clientNeed || answer.category || 'Unknown';
        if (!clientNeedStats[bucket]) clientNeedStats[bucket] = { total: 0, correct: 0 };
        clientNeedStats[bucket].total += 1;
        if (answer.isCorrect === true) clientNeedStats[bucket].correct += 1;
      });
    }
  });

  const strong = new Set();
  Object.entries(clientNeedStats).forEach(([clientNeed, stats]) => {
    const accuracy = stats.total > 0 ? (stats.correct / stats.total) : 0.5;
    if (accuracy >= 0.7) strong.add(clientNeed);
  });
  return strong;
};

// ── Helper: save CAT session to DB (fire-and-forget) ──
const saveCatSessionToDB = async (session) => {
  if (!session._dbId) return;
  try {
    await CatSession.findByIdAndUpdate(session._dbId, {
      administered: session.administered,
      responses: session.responses,
      earnedMarks: session.earnedMarks,
      totalMarks: session.totalMarks,
      theta: session.theta,
      se: session.se,
      thetaHistory: session.thetaHistory,
      answerDetails: session.answerDetails,
      currentQuestionId: session.currentQuestionId || null,
      questionNumber: session.administered.length + 1,
      lastActivityAt: new Date(),
    });
  } catch (err) {
    console.error('Failed to save CAT session to DB:', err.message);
  }
};

// @desc    Check for existing in-progress CAT session
// @route   GET /api/student/cat/session
// @access  Private
const getCatSessionStatus = async (req, res) => {
  try {
    const studentId = req.user.id;
    const dbSession = await CatSession.findOne({ student: studentId })
      .sort({ createdAt: -1 })
      .select('testType questionNumber theta se createdAt startTime lastActivityAt')
      .lean();

    if (!dbSession) {
      return res.json({ hasSession: false });
    }

    res.json({
      hasSession: true,
      testType: dbSession.testType,
      questionNumber: dbSession.questionNumber,
      theta: dbSession.theta,
      se: dbSession.se,
      sessionId: dbSession._id,
      createdAt: dbSession.createdAt,
      startTime: dbSession.startTime,
      lastActivityAt: dbSession.lastActivityAt,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Resume an in-progress CAT session
// @route   POST /api/student/cat/resume
// @access  Private
const resumeCATSession = async (req, res) => {
  try {
    const studentId = req.user.id;

    // Find the existing session
    const dbSession = await CatSession.findOne({ student: studentId })
      .sort({ createdAt: -1 })
      .lean();

    if (!dbSession) {
      return res.status(404).json({ message: 'No in-progress CAT session found.' });
    }

    // Check if already in memory (server hasn't restarted)
    const existingMemorySession = catSessions.get(studentId);
    if (existingMemorySession) {
      // Already in memory — just return the current question
      const engine = new CATEngine(existingMemorySession.engineConfig);
      const currentQ = existingMemorySession.currentQuestionId
        ? existingMemorySession.questionPool.find(q => String(q._id) === String(existingMemorySession.currentQuestionId))
        : null;

      if (currentQ) {
        const getConfidenceLevel = (se) => {
          if (!se || se === Infinity || se === -Infinity) return { level: 'Calculating...', percentage: 0 };
          const pct = Math.max(0, Math.min(100, Math.round((1 - se) * 100)));
          if (pct >= 95) return { level: 'Very High', percentage: pct };
          if (pct >= 80) return { level: 'High', percentage: pct };
          if (pct >= 60) return { level: 'Moderate', percentage: pct };
          if (pct >= 40) return { level: 'Low', percentage: pct };
          return { level: 'Very Low', percentage: pct };
        };
        const confidence = getConfidenceLevel(existingMemorySession.se);

        // ── Timer restore ──
        // Compute the effective remaining time. If the student explicitly
        // paused, the saved remaining time is what we return. If they didn't
        // pause (e.g. browser crash), subtract the elapsed wall-clock time
        // since the last save so the timer doesn't reset.
        const SESSION_TIME_LIMIT_SECONDS = 5 * 60 * 60;
        let effectiveTimeLeft = SESSION_TIME_LIMIT_SECONDS;
        const savedSeconds = Number(existingMemorySession.remainingTimeSeconds);
        const savedAt = existingMemorySession.lastTimerSavedAt ? new Date(existingMemorySession.lastTimerSavedAt) : null;
        const wasPaused = Boolean(existingMemorySession.timerPaused);
        if (Number.isFinite(savedSeconds) && savedSeconds > 0 && savedAt) {
          const elapsedSecs = wasPaused ? 0 : Math.floor((Date.now() - savedAt.getTime()) / 1000);
          effectiveTimeLeft = Math.max(0, savedSeconds - elapsedSecs);
        }

        return res.json({
          resumed: true,
          question: currentQ,
          questionNumber: existingMemorySession.administered.length + 1,
          theta: existingMemorySession.theta,
          se: existingMemorySession.se,
          confidence,
          testType: existingMemorySession.testType,
          timeLeft: effectiveTimeLeft,
          timerWasPaused: wasPaused,
        });
      }
    }

    // ── Reconstruct session from DB ──
    // Rebuild question pool from stored IDs
    const poolQuestions = await Question.find({
      _id: { $in: dbSession.questionPoolIds },
      isDraft: { $ne: true }
    }).lean();

    // For case studies, ensure IRT params are set
    const difficultyToIRT = {
      easy:   { irtDiscrimination: 0.9, irtDifficulty: -0.8, irtGuessing: 0, irtModel: '2PL' },
      medium: { irtDiscrimination: 1.0, irtDifficulty: 0.0,  irtGuessing: 0, irtModel: '2PL' },
      hard:   { irtDiscrimination: 1.1, irtDifficulty: 0.8,  irtGuessing: 0, irtModel: '2PL' },
    };
    for (const q of poolQuestions) {
      if (q.type === 'case-study' && !q.irtDiscrimination) {
        const irtParams = difficultyToIRT[q.difficulty] || difficultyToIRT.medium;
        Object.assign(q, irtParams);
      }
    }

    const engine = new CATEngine(dbSession.engineConfig);

    // Find the current question (the last one shown)
    let currentQuestion = null;
    if (dbSession.currentQuestionId) {
      currentQuestion = poolQuestions.find(q => String(q._id) === String(dbSession.currentQuestionId));
    }
    // If current question not in pool (edge case), select a new one
    if (!currentQuestion && dbSession.administered.length > 0) {
      currentQuestion = engine.selectNextItem(
        dbSession.theta,
        poolQuestions,
        dbSession.administered
      );
    }
    // If no questions administered yet, pick the first one
    if (!currentQuestion) {
      currentQuestion = engine.selectNextItem(0, poolQuestions, []);
    }

    // Reconstruct the in-memory session
    const session = {
      studentId,
      testType: dbSession.testType,
      startTime: new Date(dbSession.startTime),
      administered: dbSession.administered || [],
      responses: dbSession.responses || [],
      earnedMarks: dbSession.earnedMarks || [],
      totalMarks: dbSession.totalMarks || [],
      theta: dbSession.theta || 0,
      se: dbSession.se || 1.0,
      answerDetails: dbSession.answerDetails || [],
      thetaHistory: dbSession.thetaHistory || [],
      questionPool: poolQuestions,
      engineConfig: dbSession.engineConfig,
      currentQuestionId: currentQuestion._id,
      _dbId: dbSession._id,
    };

    catSessions.set(studentId, session);

    const getConfidenceLevel = (se) => {
      if (!se || se === Infinity || se === -Infinity) return { level: 'Calculating...', percentage: 0 };
      const pct = Math.max(0, Math.min(100, Math.round((1 - se) * 100)));
      if (pct >= 95) return { level: 'Very High', percentage: pct };
      if (pct >= 80) return { level: 'High', percentage: pct };
      if (pct >= 60) return { level: 'Moderate', percentage: pct };
      if (pct >= 40) return { level: 'Low', percentage: pct };
      return { level: 'Very Low', percentage: pct };
    };
    const confidence = getConfidenceLevel(session.se);

    // ── Timer restore (DB-rebuild path) ──
    // Same logic as the in-memory path above: use the saved remaining time
    // if available, subtracting elapsed wall-clock time if not paused.
    const SESSION_TIME_LIMIT_SECONDS = 5 * 60 * 60;
    let effectiveTimeLeft = SESSION_TIME_LIMIT_SECONDS;
    const savedSeconds = Number(dbSession.remainingTimeSeconds);
    const savedAt = dbSession.lastTimerSavedAt ? new Date(dbSession.lastTimerSavedAt) : null;
    const wasPaused = Boolean(dbSession.timerPaused);
    if (Number.isFinite(savedSeconds) && savedSeconds > 0 && savedAt) {
      const elapsedSecs = wasPaused ? 0 : Math.floor((Date.now() - savedAt.getTime()) / 1000);
      effectiveTimeLeft = Math.max(0, savedSeconds - elapsedSecs);
    }

    res.json({
      resumed: true,
      question: currentQuestion,
      questionNumber: session.administered.length + 1,
      theta: session.theta,
      se: session.se,
      confidence,
      testType: session.testType,
      timeLeft: effectiveTimeLeft,
      timerWasPaused: wasPaused,
    });

  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Save CAT/Assessment timer state (called periodically + on pause)
// @route   POST /api/student/cat/save-timer
// @access  Private
// Body: { timeLeft: number (seconds), paused: boolean }
//
// Persists the remaining session time so that on resume (after refresh,
// browser close, or pause), the client can restore the correct timeLeft
// instead of resetting to the full 5-hour session limit.
const saveCATTimer = async (req, res) => {
  try {
    const studentId = req.user.id;
    const { timeLeft, paused } = req.body || {};
    if (typeof timeLeft !== 'number' || !Number.isFinite(timeLeft) || timeLeft < 0) {
      return res.status(400).json({ message: 'timeLeft must be a non-negative number (seconds)' });
    }
    // Also update the in-memory session if it exists (so the next submit
    // doesn't overwrite with stale data)
    const memSession = catSessions.get(studentId);
    if (memSession) {
      memSession.remainingTimeSeconds = timeLeft;
      memSession.lastTimerSavedAt = new Date();
      memSession.timerPaused = Boolean(paused);
    }
    // Persist to DB (fire-and-forget would be fine, but we await so the
    // client gets confirmation. The write is small — just 3 fields.)
    await CatSession.updateOne(
      { student: studentId },
      {
        $set: {
          remainingTimeSeconds: timeLeft,
          lastTimerSavedAt: new Date(),
          timerPaused: Boolean(paused),
          lastActivityAt: new Date(),
        }
      },
      { sort: { createdAt: -1 } }
    ).catch(err => console.error('Failed to save CAT timer:', err.message));

    res.json({ success: true, timeLeft, paused: Boolean(paused) });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Start a CAT session
// @route   POST /api/student/cat/start
// @access  Private
const startCATSession = async (req, res) => {
  try {
    const studentId = req.user.id;
    const testType = req.body?.testType || 'cat';

    // ── Check for existing in-progress CAT session (resume support) ──
    const existingSession = await CatSession.findOne({ student: studentId }).sort({ createdAt: -1 }).lean();
    if (existingSession) {
      return res.json({
        hasExistingSession: true,
        message: 'You have an active CAT session in progress.',
        testType: existingSession.testType,
        questionNumber: existingSession.questionNumber,
        sessionId: existingSession._id
      });
    }

    // Clean up any orphaned in_progress TestResults
    await TestResult.deleteMany({ student: studentId, status: 'in_progress' });

    // Load student's program so CAT pool is filtered by RN/PN
    const studentUser = await User.findById(studentId).select('program').lean();
    const studentProgram = studentUser?.program || 'NCLEX-RN';
    
    // ── Pure NCLEX hardcoded defaults (no configurable settings) ──
    // minItems is set DYNAMICALLY below based on actual pool size — a smaller
    // pool just means the engine can stop earlier. We never reject a test
    // because the pool is "too small" as long as there are at least 15 questions.
    const engineConfig = {
      passingStandard: 0.0,
      minItems: 85,           // overridden below based on pool size
      maxItems: 150,
      confidenceThreshold: 0.95,
      initialAdjustment: 0.3,
      minAdjustment: 0.05,
      seDecay: 0.95,
      borderlineSeDecay: 0.975,
      borderlineThreshold: 0.2,
      partialScoring: true,
      negativeScoring: true,
      negativePenalty: 0.15,
      partialThreshold: 0.6,
      sataScoringMode: 'partial_negative',
      clozePartialScoring: true,
    };

    // ── Build question pool ──
    // ASSESSMENT: hard questions from student's weak areas (most challenging
    //   content where they need the most practice).
    // CAT: hard questions only (purely challenging adaptive test).
    let questionPool = [];

    if (testType === 'assessment') {
      // Fetch all active calibrated questions for the student's program
      const allQuestions = await Question.find({
        programType: studentProgram,
        irtDiscrimination: { $exists: true },
        irtDifficulty: { $exists: true },
        isDraft: { $ne: true }
      }).lean();

      // Fetch case studies (assign IRT params) for the student's program
      const caseStudies = await Question.find({
        programType: studentProgram,
        type: 'case-study',
        isDraft: { $ne: true }
      }).lean();

      const difficultyToIRT = {
        easy:   { irtDiscrimination: 0.9, irtDifficulty: -0.8, irtGuessing: 0, irtModel: '2PL' },
        medium: { irtDiscrimination: 1.0, irtDifficulty: 0.0,  irtGuessing: 0, irtModel: '2PL' },
        hard:   { irtDiscrimination: 1.1, irtDifficulty: 0.8,  irtGuessing: 0, irtModel: '2PL' },
      };
      const existingIds = new Set(allQuestions.map(q => String(q._id)));
      const freshCaseStudies = caseStudies.filter(cs => !existingIds.has(String(cs._id)));
      for (const cs of freshCaseStudies) {
        const irtParams = difficultyToIRT[cs.difficulty] || difficultyToIRT.medium;
        Object.assign(cs, irtParams);
        allQuestions.push(cs);
      }

      // Determine weak areas from student's past test results
      const pastResults = await TestResult.find({
        student: studentId,
        testType: { $in: ['practice', 'assessment', 'cat'] }
      }).select('answers');

      // Aggregate accuracy by clientNeed (with fallback to legacy answer.category)
      const clientNeedStats = {};
      pastResults.forEach(result => {
        if (result.answers && Array.isArray(result.answers)) {
          result.answers.forEach(answer => {
            const bucket = answer.clientNeed || answer.category || 'Unknown';
            if (!clientNeedStats[bucket]) {
              clientNeedStats[bucket] = { total: 0, correct: 0 };
            }
            clientNeedStats[bucket].total += 1;
            if (answer.isCorrect === true) clientNeedStats[bucket].correct += 1;
          });
        }
      });

      // Build weak clientNeeds (accuracy < 70%)
      const weakCategories = new Set();
      Object.entries(clientNeedStats).forEach(([clientNeed, stats]) => {
        const accuracy = stats.total > 0 ? (stats.correct / stats.total) : 0.5;
        if (accuracy < 0.7) weakCategories.add(clientNeed);
      });

      // ── Assessment pool: HARD questions from weak areas ──
      // User spec: "assessment automatically picks from their weak areas but
      // HARD questions from their weak areas"
      const regularQuestions = allQuestions.filter(q => q.type !== 'case-study');
      const caseStudyQuestions = allQuestions.filter(q => q.type === 'case-study');

      // Step 1: try hard questions from weak areas
      let weakHardQuestions = regularQuestions.filter(q =>
        weakCategories.has(q.clientNeed) && q.difficulty === 'hard'
      );

      // Step 2: if not enough hard questions in weak areas, also pull medium
      // questions from weak areas as a fallback
      if (weakHardQuestions.length < 50 && weakCategories.size > 0) {
        const weakMedium = regularQuestions.filter(q =>
          weakCategories.has(q.clientNeed) && q.difficulty === 'medium'
        );
        weakHardQuestions = weakHardQuestions.concat(weakMedium);
      }

      // Step 3: fill remainder with hard questions from any area
      const allHardQuestions = regularQuestions.filter(q => q.difficulty === 'hard');
      const weakIds = new Set(weakHardQuestions.map(q => String(q._id)));
      const fillerHard = allHardQuestions.filter(q => !weakIds.has(String(q._id)));

      // Step 4: if still not enough, fall back to all questions (new student
      // with no past data, or no hard questions at all)
      let pool = [...weakHardQuestions, ...fillerHard];
      if (pool.length < 15) {
        // New student or very small QBank — use all questions
        pool = [...allQuestions].sort(() => Math.random() - 0.5);
      }

      // Shuffle each sub-pool independently so the order is random
      const shuffled = [...pool].sort(() => Math.random() - 0.5);

      // Include up to 15 hard case studies (NGN items) for assessment
      const hardCaseStudies = caseStudyQuestions.filter(q => q.difficulty === 'hard');
      const fallbackCaseStudies = caseStudyQuestions; // fall back to all if no hard
      const selectedCaseStudies = hardCaseStudies.length > 0
        ? hardCaseStudies.sort(() => Math.random() - 0.5).slice(0, 15)
        : fallbackCaseStudies.sort(() => Math.random() - 0.5).slice(0, 15);

      questionPool = [...shuffled, ...selectedCaseStudies];

      // If weak areas had no data (new student), use all questions
      if (weakCategories.size === 0) {
        questionPool = [...allQuestions].sort(() => Math.random() - 0.5);
      }

      // Soft minimum — start the test with whatever pool size we have.
      // Old behavior rejected tests with <85 questions, which blocked new
      // students with small QBanks. Now: 15-question hard minimum, anything
      // above that runs with a dynamically scaled minItems.
      if (questionPool.length < 15) {
        return res.status(400).json({
          message: `Insufficient questions for assessment. Need at least 15, got ${questionPool.length}.`
        });
      }
    } else {
      // ── CAT mode: purely HARD questions ──
      // User spec: "cat is purely hard questions"
      const allQuestions = await Question.find({
        programType: studentProgram,
        irtDiscrimination: { $exists: true },
        irtDifficulty: { $exists: true },
        isDraft: { $ne: true },
        difficulty: 'hard'   // CAT = hard questions only
      }).lean();

      const caseStudies = await Question.find({
        programType: studentProgram,
        type: 'case-study',
        isDraft: { $ne: true },
        difficulty: 'hard'   // hard case studies only
      }).lean();

      const difficultyToIRT = {
        easy:   { irtDiscrimination: 0.9, irtDifficulty: -0.8, irtGuessing: 0, irtModel: '2PL' },
        medium: { irtDiscrimination: 1.0, irtDifficulty: 0.0,  irtGuessing: 0, irtModel: '2PL' },
        hard:   { irtDiscrimination: 1.1, irtDifficulty: 0.8,  irtGuessing: 0, irtModel: '2PL' },
      };
      const existingIds = new Set(allQuestions.map(q => String(q._id)));
      const freshCaseStudies = caseStudies.filter(cs => !existingIds.has(String(cs._id)));
      for (const cs of freshCaseStudies) {
        const irtParams = difficultyToIRT[cs.difficulty] || difficultyToIRT.hard;
        Object.assign(cs, irtParams);
        allQuestions.push(cs);
      }

      questionPool = allQuestions;

      // If we don't have enough hard questions, fall back to medium as a last
      // resort so CAT can still run (better than blocking the student)
      if (questionPool.length < 15) {
        const mediumFallback = await Question.find({
          programType: studentProgram,
          irtDiscrimination: { $exists: true },
          irtDifficulty: { $exists: true },
          isDraft: { $ne: true },
          difficulty: 'medium'
        }).lean();
        questionPool = questionPool.concat(mediumFallback);
      }

      // Soft minimum for CAT (same rationale as assessment above)
      if (questionPool.length < 15) {
        return res.status(400).json({
          message: `Insufficient calibrated questions for CAT. Need at least 15, got ${questionPool.length}.`
        });
      }
    }

    // ── Dynamically scale minItems/maxItems to fit the pool ──
    // If pool < 85, lower minItems so the engine can still stop early.
    // If pool < 150, lower maxItems so the engine doesn't request unavailable questions.
    engineConfig.minItems = Math.min(85, Math.max(15, Math.floor(questionPool.length * 0.6)));
    engineConfig.maxItems = Math.min(150, questionPool.length);

    const engine = new CATEngine(engineConfig);

    // Get first item (start with medium difficulty)
    const firstItem = engine.selectNextItem(0, questionPool, []);

    // Create session — all state lives here, engine is stateless
    const session = {
      studentId,
      testType,
      startTime: new Date(),
      administered: [],
      responses: [],
      earnedMarks: [],
      totalMarks: [],
      theta: 0,
      se: 1.0,
      answerDetails: [],
      thetaHistory: [],
      questionPool,
      engineConfig,
    };

    catSessions.set(studentId, session);

    // ── Persist session to MongoDB for resume support ──
    const dbSession = new CatSession({
      student: studentId,
      testType,
      startTime: session.startTime,
      administered: [],
      responses: [],
      earnedMarks: [],
      totalMarks: [],
      theta: 0,
      se: 1.0,
      thetaHistory: [],
      answerDetails: [],
      questionPoolIds: questionPool.map(q => q._id),
      engineConfig,
      currentQuestionId: firstItem._id,
      questionNumber: 1,
      weakCategories: testType === 'assessment' ? [...(await getWeakCategories(studentId))] : [],
      strongCategories: testType === 'assessment' ? [...(await getStrongCategories(studentId))] : [],
      lastActivityAt: new Date(),
    });
    await dbSession.save();
    session._dbId = dbSession._id; // attach DB ref for updates

    // Create an in-progress TestResult so the test appears in Previous Tests
    const inProgressResult = new TestResult({
      student: studentId,
      testName: testType === 'assessment' ? 'NCLEX Readiness Assessment' : 'CAT Adaptive Test',
      testType,
      date: new Date(),
      score: 0,
      totalQuestions: 0,
      percentage: 0,
      passed: null,
      status: 'in_progress',
      theta: 0,
      se: 1.0,
    });
    await inProgressResult.save();

    res.json({
      question: firstItem,
      questionNumber: 1,
      theta: 0,
      se: 1.0,
    });
    
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Submit answer and get next CAT question
// @route   POST /api/student/cat/answer
// @access  Private
const submitCATAnswer = async (req, res) => {
  try {
    const studentId = req.user.id;
    const { questionId, answer, subQuestionId, subQuestionAnswers, proctoring, timeSpentSeconds } = req.body;
    
    // Get session — try in-memory first, fall back to DB (server restart resilience)
    let session = catSessions.get(studentId);
    if (!session) {
      // Try to restore from DB
      const dbSession = await CatSession.findOne({ student: studentId }).sort({ createdAt: -1 }).lean();
      if (dbSession) {
        // Reconstruct in-memory session from DB (same logic as resume)
        const poolQuestions = await Question.find({
          _id: { $in: dbSession.questionPoolIds },
          isDraft: { $ne: true }
        }).lean();
        const difficultyToIRT = {
          easy:   { irtDiscrimination: 0.9, irtDifficulty: -0.8, irtGuessing: 0, irtModel: '2PL' },
          medium: { irtDiscrimination: 1.0, irtDifficulty: 0.0,  irtGuessing: 0, irtModel: '2PL' },
          hard:   { irtDiscrimination: 1.1, irtDifficulty: 0.8,  irtGuessing: 0, irtModel: '2PL' },
        };
        for (const q of poolQuestions) {
          if (q.type === 'case-study' && !q.irtDiscrimination) {
            const irtParams = difficultyToIRT[q.difficulty] || difficultyToIRT.medium;
            Object.assign(q, irtParams);
          }
        }
        session = {
          studentId,
          testType: dbSession.testType,
          startTime: new Date(dbSession.startTime),
          administered: dbSession.administered || [],
          responses: dbSession.responses || [],
          earnedMarks: dbSession.earnedMarks || [],
          totalMarks: dbSession.totalMarks || [],
          theta: dbSession.theta || 0,
          se: dbSession.se || 1.0,
          answerDetails: dbSession.answerDetails || [],
          thetaHistory: dbSession.thetaHistory || [],
          questionPool: poolQuestions,
          engineConfig: dbSession.engineConfig,
          currentQuestionId: dbSession.currentQuestionId || null,
          _dbId: dbSession._id,
        };
        catSessions.set(studentId, session);
      }
    }

    if (!session) {
      return res.status(404).json({ message: 'CAT session not found. It may have expired.' });
    }
    
    // Use CACHED question pool instead of querying DB every time (MAJOR speedup)
    const questionPool = session.questionPool || [];
    const question = questionPool.find(q => String(q._id) === String(questionId))
      || await Question.findById(questionId).lean(); // fallback to DB if not in cache
    
      if (!question) {
        return res.status(404).json({ message: 'Question not found' });
      }

      // For case-study sub-questions: evaluate against the SUB-question, not the parent
      let effectiveQuestion = question;
      let effectiveAnswer = answer;
      let batchEvaluations = []; // For case studies: evaluate ALL sub-questions

      if (question.type === 'case-study' && Array.isArray(question.questions)) {
        if (Array.isArray(subQuestionAnswers) && subQuestionAnswers.length > 0) {
          // Batch mode: evaluate ALL sub-questions at once
          for (const subAnswer of subQuestionAnswers) {
            const subQ = question.questions.find(sq => String(sq._id) === String(subAnswer.subQuestionId));
            if (subQ) {
              const subEval = evaluateCATAnswer(subQ, subAnswer.answer, session.engineConfig);
              batchEvaluations.push({
                ...subEval,
                subQuestionId: subAnswer.subQuestionId,
                userAnswer: subAnswer.answer,
                questionType: subQ.type
              });
            }
          }
        } else if (subQuestionId) {
          // Legacy single sub-question mode (fallback)
          const subQ = question.questions.find(sq => String(sq._id) === String(subQuestionId));
          if (subQ) {
            effectiveQuestion = subQ;
          }
        }
      }

      // Record response with marks-based scoring
      let evaluation;
      if (batchEvaluations.length > 0) {
        // Case study batch: aggregate results for IRT
        const allCorrect = batchEvaluations.every(e => e.isCorrect === true);
        const totalEarned = batchEvaluations.reduce((s, e) => s + e.earnedMarks, 0);
        const totalPossible = batchEvaluations.reduce((s, e) => s + e.totalMarks, 0);
        evaluation = {
          isCorrect: allCorrect ? true : false, // partial counts as incorrect (per user spec)
          earnedMarks: totalEarned,
          totalMarks: totalPossible
        };
        // Store each sub-question's details separately
        for (const sub of batchEvaluations) {
          session.answerDetails.push({
            questionId,
            subQuestionId: sub.subQuestionId,
            userAnswer: sub.userAnswer,
            earnedMarks: sub.earnedMarks,
            totalMarks: sub.totalMarks,
            isCorrect: sub.isCorrect,
            questionType: sub.questionType,
            scenario: question.scenario,
            timeSpentSeconds: timeSpentSeconds || 0
          });
        }
      } else {
        evaluation = evaluateCATAnswer(effectiveQuestion, effectiveAnswer, session.engineConfig);
        if (!session.answerDetails) session.answerDetails = [];
        session.answerDetails.push({
          questionId,
          subQuestionId: subQuestionId || null,
          userAnswer: effectiveAnswer,
          earnedMarks: evaluation.earnedMarks,
          totalMarks: evaluation.totalMarks,
          isCorrect: evaluation.isCorrect,
          questionType: effectiveQuestion.type,
          scenario: question.type === 'case-study' ? question.scenario : undefined,
          timeSpentSeconds: timeSpentSeconds || 0
        });
      }
      session.administered.push(questionId);
      // For CAT engine (IRT ability estimation), use binary response
      session.responses.push(evaluation.isCorrect === true ? 1 : 0);
      // For points-based scoring (display/results)
      if (!session.earnedMarks) session.earnedMarks = [];
      if (!session.totalMarks) session.totalMarks = [];
      session.earnedMarks.push(evaluation.earnedMarks);
      session.totalMarks.push(evaluation.totalMarks);
    
    // ── Create engine from session config (stateless — all state in session) ──
    const engine = new CATEngine(session.engineConfig);

    // ── Process response: update theta + SE ──
    const isCorrect = evaluation.isCorrect === true;
    const processResult = engine.processResponse(
      session.theta, session.se, isCorrect,
      session.administered.length,
      question.type,
      evaluation.earnedMarks || 0,
      evaluation.totalMarks || 0
    );
    session.theta = processResult.theta;
    session.se = processResult.se;

    // Track theta history (for time-out evaluation + admin analytics)
    if (!session.thetaHistory) session.thetaHistory = [];
    session.thetaHistory.push(session.theta);

    // ── Confidence display (confidence = 1 − SE per spec) ──
    const getConfidenceLevel = (se) => {
      if (!se || se === Infinity || se === -Infinity) return { level: 'Calculating...', percentage: 0 };
      const pct = Math.max(0, Math.min(100, Math.round((1 - se) * 100)));
      if (pct >= 95) return { level: 'Very High', percentage: pct };
      if (pct >= 80) return { level: 'High', percentage: pct };
      if (pct >= 60) return { level: 'Moderate', percentage: pct };
      if (pct >= 40) return { level: 'Low', percentage: pct };
      return { level: 'Very Low', percentage: pct };
    };
    const confidence = getConfidenceLevel(session.se);

    // ── Check stopping rules ──
    const stopResult = engine.shouldStop(session.theta, session.se, session.administered.length);

    if (stopResult.shouldStop) {
      const passed = stopResult.passed;
      
      // Save test result
      const testName = session.testType === 'assessment' ? 'Assessment' : 'CAT Adaptive Test';
      const totalEarned = (session.earnedMarks || []).reduce((s, m) => s + m, 0);
      const totalPossible = (session.totalMarks || []).reduce((s, m) => s + m, 0);
      const percentage = totalPossible > 0 ? Math.round((totalEarned / totalPossible) * 100) : 0;

      // Build answers array with full details (handles both regular and case-study sub-questions)
      const answerDetails = session.answerDetails || [];
      const answers = answerDetails.map((detail) => {
        let questionData;
        if (detail.subQuestionId && detail.questionId) {
          // Case-study sub-question: fetch from parent in cached pool
          const parent = questionPool.find(d => String(d._id) === String(detail.questionId));
          if (parent && Array.isArray(parent.questions)) {
            questionData = parent.questions.find(sq => String(sq._id) === String(detail.subQuestionId));
          }
        } else {
          // Regular question: find in cached pool
          questionData = questionPool.find(d => String(d._id) === String(detail.questionId));
        }

        return {
          questionId: detail.subQuestionId || detail.questionId,
          userAnswer: detail.userAnswer,
          isCorrect: detail.isCorrect,
          earnedMarks: detail.earnedMarks,
          totalMarks: detail.totalMarks,
          correctAnswer: questionData?.correctAnswer,
          questionText: questionData?.questionText,
          questionImageUrl: questionData?.questionImageUrl,
          options: questionData?.options,
          type: questionData?.type || detail.questionType,
          rationale: questionData?.rationale,
          rationaleImageUrl: questionData?.rationaleImageUrl,
          scenario: detail.scenario,
          matrixRows: questionData?.matrixRows,
          matrixColumns: questionData?.matrixColumns,
          hotspotImageUrl: questionData?.hotspotImageUrl,
          hotspotTargets: questionData?.hotspotTargets,
          clozeTemplate: questionData?.clozeTemplate,
          clozeBlanks: questionData?.clozeBlanks,
          highlightStart: questionData?.highlightStart,
          highlightEnd: questionData?.highlightEnd,
          category: questionData?.clientNeed || questionData?.category,
          subcategory: '',
          clientNeed: questionData?.clientNeed,
          parentCaseStudyId: detail.subQuestionId ? detail.questionId : undefined,
          parentCaseStudyType: detail.subQuestionId ? (questionPool.find(d => String(d._id) === String(detail.questionId))?.caseStudyType || 'layered') : undefined,
          timeSpentSeconds: detail.timeSpentSeconds || session.questionTimeSpent?.[detail.subQuestionId || detail.questionId] || 0,
        };
      });

      const totalQuestionsCount = answers.length;

      const endTime = new Date();
      const testResult = new TestResult({
        student: studentId,
        testName,
        testType: session.testType,
        date: endTime,
        startTime: session.startTime instanceof Date ? session.startTime : new Date(session.startTime),
        endTime,
        score: answers.filter(a => a.isCorrect === true).length,
        totalQuestions: session.administered.length, // number of questions actually shown to student
        totalAnswerEntries: totalQuestionsCount, // includes sub-questions from case studies
        totalPoints: totalPossible,
        earnedPoints: totalEarned,
        timeTaken: (endTime - session.startTime) / 60000,
        percentage,
        passed,
        theta: session.theta,
        se: session.se,
        confidence,
        answers,
        proctoring: proctoring || null
      });
      
      await testResult.save();

      // ── Update student's seen/incorrect/reattempt tracking ──
      // CAT questions weren't being added to seenQuestions/incorrectQuestions,
      // which meant the Create Test counters ignored CAT activity. Fix that now
      // by walking every administered question and applying the same logic as
      // submitTest (lines ~343-383).
      try {
        const catUser = await User.findById(studentId)
          .select('seenQuestions incorrectQuestions correctOnReattemptQuestions');
        if (catUser) {
          if (!catUser.seenQuestions) catUser.seenQuestions = [];
          if (!catUser.incorrectQuestions) catUser.incorrectQuestions = [];
          if (!catUser.correctOnReattemptQuestions) catUser.correctOnReattemptQuestions = [];

          for (const ans of answers) {
            // For case-study sub-questions, track the parent question ID instead
            const trackId = ans.parentCaseStudyId || ans.questionId;
            const trackIdStr = String(trackId);

            // Add to seenQuestions if not already there
            if (!catUser.seenQuestions.some(id => String(id) === trackIdStr)) {
              catUser.seenQuestions.push(trackId);
            }

            if (ans.isCorrect === true) {
              // Correct: if previously incorrect, mark as correctOnReattempt
              const wasIncorrect = catUser.incorrectQuestions.some(
                item => String(item.questionId) === trackIdStr
              );
              catUser.incorrectQuestions = catUser.incorrectQuestions.filter(
                item => String(item.questionId) !== trackIdStr
              );
              if (wasIncorrect && !catUser.correctOnReattemptQuestions.some(id => String(id) === trackIdStr)) {
                catUser.correctOnReattemptQuestions.push(trackId);
              }
            } else {
              // Incorrect: add to incorrectQuestions (or increment attemptCount)
              const existing = catUser.incorrectQuestions.find(
                item => String(item.questionId) === trackIdStr
              );
              if (existing) {
                existing.attemptCount += 1;
                existing.lastAttempted = new Date();
              } else {
                catUser.incorrectQuestions.push({
                  questionId: trackId,
                  attemptCount: 1,
                  lastAttempted: new Date()
                });
              }
              // Remove from correctOnReattemptQuestions if present
              catUser.correctOnReattemptQuestions = catUser.correctOnReattemptQuestions.filter(
                id => String(id) !== trackIdStr
              );
            }
          }
          await catUser.save();
        }
      } catch (trackErr) {
        console.error('[CAT] Failed to update seen/incorrect tracking:', trackErr.message);
        // Non-blocking — test result was already saved successfully
      }

      // Delete any in-progress records for this student (created at session start)
      await TestResult.deleteMany({ student: studentId, status: 'in_progress' });

      // ── Clean up DB session ──
      await CatSession.deleteMany({ student: studentId });
      
      // Clear session
      catSessions.delete(studentId);

      // ── Send Clinical Performance Report (CPR) email ──
      // Fire-and-forget — don't block the API response on email delivery.
      // Only sends if SMTP/Brevo is configured; failures are logged but non-blocking.
      (async () => {
        try {
          const cprUser = await User.findById(studentId).select('email name firstName');
          if (cprUser && cprUser.email) {
            const cprResult = await sendCPRReportEmail({
              to: cprUser.email,
              studentName: cprUser.firstName || cprUser.name || 'there',
              testType: session.testType,
              testResult,
              answers
            });
            console.log(`[CPR] Email send to ${cprUser.email}:`, cprResult.sent ? 'OK' : `FAILED (${cprResult.reason || cprResult.error})`);
          }
        } catch (cprErr) {
          console.error('[CPR] Failed to send performance report email:', cprErr.message);
        }
      })();

      return res.json({
        status: 'completed',
        result: testResult
      });
    }
    
    // Select next question based on current theta
    const nextItem = engine.selectNextItem(
      session.theta,
      questionPool,
      session.administered
    );
    
    // Track current question ID in session
    session.currentQuestionId = nextItem._id;

    // Update session
    catSessions.set(studentId, session);
    
    // ── Persist session to DB (fire-and-forget — don't block response) ──
    saveCatSessionToDB(session);
    
    res.json({
      question: nextItem,
      questionNumber: session.administered.length + 1,
      theta: session.theta,
      se: session.se,
      confidence,
      status: 'continue'
    });
    
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

// Simple in-memory session store (use Redis in production)
const catSessions = new Map();

// @desc    Abandon an in-progress CAT session
// @route   POST /api/student/cat/abandon
// @access  Private
const abandonCATSession = async (req, res) => {
  try {
    const studentId = req.user.id;

    // Clear in-memory session
    catSessions.delete(studentId);

    // Clean up DB session
    await CatSession.deleteMany({ student: studentId });

    // Remove in-progress TestResult
    await TestResult.deleteMany({ student: studentId, status: 'in_progress' });

    res.json({ message: 'Session abandoned successfully.' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Check if student needs weekly review
// @route   GET /api/student/check-weekly-review
// @access  Private
const checkWeeklyReview = async (req, res) => {
  try {
    const studentId = req.user.id;
    const user = await User.findById(studentId).select('lastReview createdAt');
    if (!user) {
      return res.status(404).json({ message: 'Student not found' });
    }

    const reviewIntervalMs = 7 * 24 * 60 * 60 * 1000;
    const now = Date.now();
    const createdAtMs = user.createdAt ? new Date(user.createdAt).getTime() : now;
    const lastReviewMs = Number(user.lastReview) || 0;
    const referenceTime = Math.max(createdAtMs, lastReviewMs);
    const accountAgeMs = now - createdAtMs;

    // Prevent the popup for brand-new accounts and users with no test activity yet.
    if (accountAgeMs < reviewIntervalMs) {
      return res.json({ needsReview: false });
    }

    const hasCompletedAnyTest = await TestResult.exists({ student: studentId });
    if (!hasCompletedAnyTest) {
      return res.json({ needsReview: false });
    }

    // Weekly reminder after signup (7 days) and then every 7 days after dismissal/review.
    const needsReview = now - referenceTime >= reviewIntervalMs;
    
    res.json({ needsReview });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Mark weekly review as done
// @route   POST /api/student/mark-review-done
// @access  Private
const markReviewDone = async (req, res) => {
  try {
    const studentId = req.user.id;
    await User.findByIdAndUpdate(studentId, {
      lastReview: Date.now()
    });
    res.json({ message: 'Review marked as done' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Get public test review status for popup flow
// @route   GET /api/student/public-test-review-status
// @access  Private
const getPublicTestReviewStatus = async (req, res) => {
  try {
    const studentId = req.user.id;
    const user = await User.findById(studentId).select('publicTestResult');
    if (!user) {
      return res.status(404).json({ message: 'Student not found' });
    }

    const submittedAt = user?.publicTestResult?.submittedAt ? new Date(user.publicTestResult.submittedAt) : null;
    if (!submittedAt || Number.isNaN(submittedAt.getTime())) {
      return res.json({ hasReview: false, needsPrompt: false });
    }

    const reviewedAt = user?.publicTestResult?.reviewedAt ? new Date(user.publicTestResult.reviewedAt) : null;
    const isReviewed = Boolean(reviewedAt && !Number.isNaN(reviewedAt.getTime()));

    const latestPublicReview = await TestResult.findOne({
      student: studentId,
      testName: /public knowledge test/i
    })
      .sort({ date: -1, createdAt: -1 })
      .select('_id date testName percentage');

    return res.json({
      hasReview: true,
      needsPrompt: !isReviewed,
      reviewed: isReviewed,
      submittedAt,
      reviewedAt: isReviewed ? reviewedAt : null,
      percentage: Number(user?.publicTestResult?.percentage || 0),
      reviewResultId: latestPublicReview?._id || null
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Mark public test review as reviewed
// @route   POST /api/student/public-test-review-reviewed
// @access  Private
const markPublicTestReviewReviewed = async (req, res) => {
  try {
    const studentId = req.user.id;
    const user = await User.findById(studentId).select('publicTestResult');
    if (!user) {
      return res.status(404).json({ message: 'Student not found' });
    }

    const submittedAt = user?.publicTestResult?.submittedAt ? new Date(user.publicTestResult.submittedAt) : null;
    if (!submittedAt || Number.isNaN(submittedAt.getTime())) {
      return res.status(400).json({ message: 'No public test result to review' });
    }

    user.publicTestResult = {
      ...user.publicTestResult,
      reviewedAt: new Date()
    };
    await user.save();
    return res.json({ marked: true });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Register/update a student's web push (FCM) token
// @route   POST /api/student/fcm-token
// @access  Private
const registerFcmToken = async (req, res) => {
  try {
    const rawToken = String(req.body?.token || '').trim();
    if (!rawToken || rawToken.length < 20) {
      return res.status(400).json({ message: 'Valid FCM token is required' });
    }

    const user = await User.findById(req.user.id).select('role fcmTokens');
    if (!user || user.role !== 'student') {
      return res.status(404).json({ message: 'Student not found' });
    }

    if (!Array.isArray(user.fcmTokens)) {
      user.fcmTokens = [];
    }

    // Keep a token associated with a single student account at a time.
    await User.updateMany(
      { _id: { $ne: user._id }, fcmTokens: rawToken },
      { $pull: { fcmTokens: rawToken } }
    );

    const deduped = [
      rawToken,
      ...user.fcmTokens.filter((token) => token !== rawToken)
    ].slice(0, MAX_FCM_TOKENS_PER_STUDENT);

    user.fcmTokens = deduped;
    await user.save();

    res.json({
      message: 'FCM token registered',
      registered: true,
      tokenCount: user.fcmTokens.length
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Unregister a student's web push (FCM) token
// @route   DELETE /api/student/fcm-token
// @access  Private
const unregisterFcmToken = async (req, res) => {
  try {
    const rawToken = String(req.body?.token || '').trim();
    if (!rawToken) {
      return res.status(400).json({ message: 'FCM token is required' });
    }

    await User.findByIdAndUpdate(req.user.id, { $pull: { fcmTokens: rawToken } });
    res.json({ message: 'FCM token removed', removed: true });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Submit weekly student feedback
// @route   POST /api/student/feedback
// @access  Private
const submitStudentFeedback = async (req, res) => {
  try {
    const { message, rating } = req.body;
    const studentId = req.user.id;

    const user = await User.findById(studentId).select('name email');
    if (!user) {
      return res.status(404).json({ message: 'Student not found' });
    }

    if (!message || !String(message).trim()) {
      return res.status(400).json({ message: 'Feedback message is required' });
    }

    const numericRating = Number(rating);
    if (!Number.isFinite(numericRating) || numericRating < 1 || numericRating > 5) {
      return res.status(400).json({ message: 'Rating must be between 1 and 5' });
    }

    const feedback = await Feedback.create({
      student: user._id,
      studentName: user.name,
      studentEmail: user.email,
      message: String(message).trim(),
      rating: Math.round(numericRating),
      status: 'new'
    });

    // Mark popup as completed so it does not keep showing this week.
    await User.findByIdAndUpdate(studentId, { lastReview: Date.now() });

    res.status(201).json({
      message: 'Feedback submitted successfully',
      feedback
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Get exam support chat messages for current student/session
// @route   GET /api/student/exam-support/messages
// @access  Private
const getExamSupportMessages = async (req, res) => {
  try {
    const studentId = req.user.id;
    const sessionId = String(req.query?.sessionId || '').trim();
    if (!sessionId) {
      return res.status(400).json({ message: 'sessionId is required' });
    }

    const messages = await ExamSupportMessage.find({ student: studentId, sessionId })
      .sort({ createdAt: 1 })
      .limit(200)
      .lean();

    await ExamSupportMessage.updateMany(
      { student: studentId, sessionId, senderRole: { $in: ['admin', 'superadmin'] }, isReadByStudent: false },
      { $set: { isReadByStudent: true } }
    );

    res.json(messages);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Send exam support message as student
// @route   POST /api/student/exam-support/messages
// @access  Private
const sendExamSupportMessage = async (req, res) => {
  try {
    const studentId = req.user.id;
    const sessionId = String(req.body?.sessionId || '').trim();
    const message = String(req.body?.message || '').trim();
    if (!sessionId || !message) {
      return res.status(400).json({ message: 'sessionId and message are required' });
    }

    const user = await User.findById(studentId).select('name email');
    if (!user) return res.status(404).json({ message: 'Student not found' });

    const priorStudentMessages = await ExamSupportMessage.countDocuments({
      student: studentId,
      sessionId,
      senderRole: 'student'
    });

    const created = await ExamSupportMessage.create({
      student: studentId,
      studentName: user.name || 'Student',
      sessionId,
      senderRole: 'student',
      senderName: user.name || 'Student',
      message,
      isReadByAdmin: false,
      isReadByStudent: true
    });

    if (priorStudentMessages === 0) {
      const emailResult = await sendExamSupportUsageEmail({
        studentName: user.name || 'Student',
        studentEmail: user.email || 'Unknown',
        sessionId,
        message
      });
      if (!emailResult?.sent) {
        console.warn('Exam support usage email was not sent:', emailResult?.reason || 'unknown_reason');
      }
    }

    res.status(201).json(created);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Get detailed performance data with all answers for filtering
// @route   GET /api/student/performance-detailed
// @access  Private
const getPerformanceDataDetailed = async (req, res) => {
  try {
    const studentId = req.user.id;

    const testResults = await TestResult.find({ student: studentId, status: 'completed' })
      .sort({ date: 1 })
      .select('date percentage answers score totalQuestions');

    const user = await User.findById(studentId).select('seenQuestions program');
    const seenSet = new Set((user?.seenQuestions || []).map(id => String(id)));
    const studentProgram = user?.program || 'NCLEX-RN';

    // Score trend (last 10 tests)
    const trend = testResults.slice(-10).map(t => ({
      date: t.date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
      score: t.percentage
    }));

    // Aggregate all answers for filtering
    const allAnswers = [];
    const clientNeedStats = {};

    testResults.forEach(result => {
      if (result.answers && Array.isArray(result.answers)) {
        result.answers.forEach(answer => {
          allAnswers.push({
            ...answer.toObject ? answer.toObject() : answer,
            testDate: result.date,
            testId: result._id
          });

          // ClientNeed stats — prefer clientNeed, fall back to legacy answer.category
          const bucket = answer.clientNeed || answer.category || 'Unknown';
          if (!clientNeedStats[bucket]) {
            clientNeedStats[bucket] = { total: 0, correct: 0 };
          }
          clientNeedStats[bucket].total += 1;
          if (answer.isCorrect === true) {
            clientNeedStats[bucket].correct += 1;
          }
        });
      }
    });

    const weakAreas = Object.entries(clientNeedStats).map(([clientNeed, stats]) => ({
      clientNeed,
      accuracy: stats.total > 0 ? Math.round((stats.correct / stats.total) * 100) : 0
    })).sort((a, b) => a.accuracy - b.accuracy);

    // ── Bank-level statistics per clientNeed (single-field model) ──
    // Filter by student's program so PN students see PN counts only.
    const allQuestions = await Question.find(
      { isDraft: { $ne: true }, programType: studentProgram },
      '_id clientNeed type programType'
    ).lean();

    // Per-client-need: { total, used }
    const bankByClientNeed = {};

    for (const q of allQuestions) {
      const qId = String(q._id);
      const isUsed = seenSet.has(qId);

      if (q.clientNeed && isValidClientNeed(q.clientNeed)) {
        if (!bankByClientNeed[q.clientNeed]) bankByClientNeed[q.clientNeed] = { total: 0, used: 0 };
        bankByClientNeed[q.clientNeed].total++;
        if (isUsed) bankByClientNeed[q.clientNeed].used++;
      }
    }

    res.json({
      trend,
      weakAreas: weakAreas.length > 0 ? weakAreas : [
        { clientNeed: 'No data yet', accuracy: 0 }
      ],
      stats: {
        totalTests: testResults.length,
        averageScore: testResults.length > 0
          ? Math.round(testResults.reduce((sum, t) => sum + t.percentage, 0) / testResults.length)
          : 0,
        bestScore: testResults.length > 0
          ? Math.max(...testResults.map(t => t.percentage))
          : 0
      },
      allAnswers,
      // Bank totals — guard usedQuestionCount against exceeding totalQuestionBank
      // (seenQuestions can contain IDs of deleted/drafted questions)
      totalQuestionBank: allQuestions.length,
      usedQuestionCount: Math.min(seenSet.size, allQuestions.length),
      bankByClientNeed
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Get question counts by NCLEX Client Needs (15 flat categories)
// @route   GET /api/student/client-needs-counts
// @access  Private
const getClientNeedsCounts = async (req, res) => {
  try {
    // Single-field clientNeed model — query questions whose clientNeed is one
    // of the 15 canonical NCLEX categories. This mirrors how generateTest
    // queries (it matches clientNeed via $in), ensuring the displayed counts
    // match the questions actually available.
    // Filter by student's program so PN students see PN counts only.
    const studentDoc = await User.findById(req.user.id).select('program').lean();
    const studentProgram = studentDoc?.program || 'NCLEX-RN';

    const questions = await Question.find(
      {
        isDraft: { $ne: true },
        programType: studentProgram,
        clientNeed: { $in: NCLEX_CLIENT_NEEDS_CATEGORIES }
      },
      'clientNeed category isNextGen type programType'
    ).lean();

    // Build counts keyed by canonical clientNeed name (already a canonical
    // string — no normalization needed since the Question schema enforces
    // the enum).
    const countsByClientNeed = {};
    const ngnCountsByClientNeed = {};
    const countsByCategory = {};
    const ngnCountsByCategory = {};

    for (const q of questions) {
      const key = q.clientNeed;
      if (!key) continue;

      // Determine if this is an NGN question (case-study type)
      const isNgn = q.type === 'case-study';
      if (isNgn) {
        // Case studies (NGN) counted separately
        ngnCountsByClientNeed[key] = (ngnCountsByClientNeed[key] || 0) + 1;
      } else {
        // Normal questions
        countsByClientNeed[key] = (countsByClientNeed[key] || 0) + 1;
      }

      // Also bucket by subject category (parallel axis — every question has both)
      if (q.category && isValidCategory(q.category)) {
        if (isNgn) {
          ngnCountsByCategory[q.category] = (ngnCountsByCategory[q.category] || 0) + 1;
        } else {
          countsByCategory[q.category] = (countsByCategory[q.category] || 0) + 1;
        }
      }
    }

    res.json({
      countsByClientNeed,
      ngnCountsByClientNeed,
      countsByCategory,
      ngnCountsByCategory
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Get question status counts (unused, incorrect, marked, omitted, correct)
// @route   GET /api/student/question-status-counts
// @access  Private
const getQuestionStatusCounts = async (req, res) => {
  try {
    const studentId = req.user.id;
    const user = await User.findById(studentId);

    // ── Auto-repair: fix case-study questions missing caseStudyType ──
    // This ensures counters are always accurate even if backfill hasn't run
    try {
      const CaseStudy = require('../models/CaseStudy');
      const TYPE_MAP = { '6-question': 'layered', matrix: 'matrix', bowtie: 'bowtie', trend: 'trend' };
      const broken = await Question.find({ type: 'case-study', $or: [{ caseStudyType: null }, { caseStudyType: '' }, { caseStudyType: { $exists: false } }] }).select('_id caseStudyType caseStudyId').lean();
      if (broken.length > 0) {
        console.log(`[backfill] Found ${broken.length} case-study questions missing caseStudyType, repairing...`);
        for (const q of broken) {
          // Find matching CaseStudy by linkedQuestionId or caseStudyId
          const cs = await CaseStudy.findOne({ $or: [{ linkedQuestionId: q._id }, { _id: q.caseStudyId }] }).select('type linkedQuestionId title clientNeed scenario sections questions').lean();
          if (cs) {
            const mapped = TYPE_MAP[cs.type] || 'layered';
            await Question.findByIdAndUpdate(q._id, { $set: { caseStudyType: mapped } });
          }
        }
        console.log(`[backfill] Repair complete`);
      }

      // Also create missing linked questions for case studies that have no linkedQuestionId
      const orphanedCS = await CaseStudy.find({
        $or: [{ linkedQuestionId: null }, { linkedQuestionId: { $exists: false } }]
      }).lean();
      if (orphanedCS.length > 0) {
        console.log(`[backfill] Found ${orphanedCS.length} case studies without linked questions, creating...`);
        for (const cs of orphanedCS) {
          const mapped = TYPE_MAP[cs.type] || 'layered';
          const payload = {
            type: 'case-study',
            clientNeed: cs.clientNeed || '',
            questionText: cs.title || '',
            rationale: cs.scenario || '',
            difficulty: 'medium',
            scenario: cs.scenario || '',
            sections: Array.isArray(cs.sections) ? cs.sections : [],
            questions: Array.isArray(cs.questions) ? cs.questions : [],
            caseStudyId: cs._id,
            caseStudyType: mapped,
            isDraft: false,
          };
          try {
            const linked = await Question.create(payload);
            await CaseStudy.findByIdAndUpdate(cs._id, { linkedQuestionId: linked._id });
            console.log(`[backfill] Created linked question for "${cs.title}" (${mapped})`);
          } catch (createErr) {
            console.error(`[backfill] Failed to create linked question for "${cs.title}":`, createErr.message);
          }
        }
      }
    } catch (bfErr) {
      console.error('[backfill] Auto-repair failed (non-blocking):', bfErr.message);
    }

    // Get all questions with fields needed to determine which "tab" they belong to
    // FILTER by student's program so PN students only see PN questions, RN see RN.
    const studentProgram = user?.program || 'NCLEX-RN';
    const allQuestions = await Question.find(
      { isDraft: { $ne: true }, programType: studentProgram },
      '_id clientNeed category isNextGen type caseStudyType questions programType'
    ).lean();

    // Get status sets from user document
    const seenSet = new Set((user.seenQuestions || []).map(id => String(id)));
    // ⚠️ BUG FIX: incorrectQuestions is an array of OBJECTS { questionId, ... },
    // NOT plain ObjectIds. The old code did `String(id)` on the whole object,
    // which produced "[object Object]" for every entry → incorrectSet never
    // matched any real question ID → incorrect counter was always 0.
    // Fix: extract .questionId from each entry.
    const incorrectSet = new Set((user.incorrectQuestions || []).map(item => {
      if (item && typeof item === 'object' && item.questionId) return String(item.questionId);
      return String(item); // legacy plain-ObjectId fallback
    }));
    // Build a set of questions that were previously wrong but are now correct on reattempt
    const correctOnReattemptSet = new Set((user.correctOnReattemptQuestions || []).map(id => String(id)));
    const markedSet = new Set((user.markedQuestions || []).map(id => String(id)));
    const omittedSet = new Set((user.customTestOmittedQuestions || []).map(id => String(id)));

    // Helper: compute status counts for a given list of question IDs.
    // Five-bucket classification:
    //   unused                — never seen by this student
    //   correct               — answered correctly on first attempt (in seenSet,
    //                          NOT in incorrectSet, NOT in correctOnReattemptSet)
    //   incorrect             — currently wrong, not yet re-attempted correctly (in incorrectSet)
    //   correctOnReattempt    — was incorrect before, now answered correctly
    //                          (in correctOnReattemptSet, NOT in incorrectSet)
    //   marked / omitted      — flagged by student (takes precedence)
    const computeCounts = (questionIds) => {
      const counts = { unused: 0, correct: 0, incorrect: 0, correctOnReattempt: 0, marked: 0, omitted: 0 };

      for (const qId of questionIds) {
        if (markedSet.has(qId)) {
          counts.marked++;
        } else if (omittedSet.has(qId)) {
          counts.omitted++;
        } else if (incorrectSet.has(qId)) {
          // Currently in incorrectSet = student got it wrong and hasn't
          // re-attempted correctly yet (correct re-attempt REMOVES from incorrectSet)
          counts.incorrect++;
        } else if (correctOnReattemptSet.has(qId)) {
          // Was wrong before, now correct — but not currently in incorrectSet
          counts.correctOnReattempt++;
        } else if (seenSet.has(qId)) {
          // In seenSet only = answered correctly on first attempt
          counts.correct++;
        } else {
          counts.unused++;
        }
      }
      return counts;
    };

    // Partition questions into buckets for both Subjects (category) AND Client Needs tabs.
    // Every question has BOTH `category` AND `clientNeed` — no subcategories.
    const subjectQuestionIds = [];        // Normal questions (non-case-study) with a valid category
    const subjectNgnIds = [];              // Case studies with a valid category
    const clientNeedQuestionIds = [];     // Normal questions with valid clientNeed
    const clientNeedNgnIds = [];          // Case studies with valid clientNeed
    const caseStudyQuestionIds = [];      // All case studies

    // Per-subject status buckets — map of category -> { questionIds: [], ngnIds: [] }
    const perCategoryIds = {};
    const perCategoryNgnIds = {};
    for (const cat of SUBJECT_CATEGORIES) {
      perCategoryIds[cat] = [];
      perCategoryNgnIds[cat] = [];
    }

    // Per-clientNeed status buckets — map of clientNeed -> { questionIds: [], ngnIds: [] }
    const perClientNeedIds = {};
    const perClientNeedNgnIds = {};
    for (const cn of NCLEX_CLIENT_NEEDS_CATEGORIES) {
      perClientNeedIds[cn] = [];
      perClientNeedNgnIds[cn] = [];
    }

    // Per-category-per-type buckets — used by Step 1 pills to show
    // All/Unfolding/Standalone breakdown within selected categories.
    // Shape: { [category]: { all: [], unfolding: [], standalone: [] } }
    const perCategoryByType = {};
    const perClientNeedByType = {};
    for (const cat of SUBJECT_CATEGORIES) {
      perCategoryByType[cat] = { all: [], unfolding: [], standalone: [] };
    }
    for (const cn of NCLEX_CLIENT_NEEDS_CATEGORIES) {
      perClientNeedByType[cn] = { all: [], unfolding: [], standalone: [] };
    }

    // Per-type question ID buckets for type-filter pills
    const sataQuestionIds = [];
    const unfoldingQuestionIds = [];
    const standaloneQuestionIds = [];

    for (const q of allQuestions) {
      const qId = String(q._id);
      const isCaseStudy = q.type === 'case-study';

      // Determine the question's "type bucket" for the Step 1 pills:
      //   - 'unfolding'  = layered case studies (6-question)
      //   - 'standalone'  = bowtie or trend case studies (single-question NGN)
      //   - 'all'         = everything else (multiple-choice, sata, fill-blank, etc.) + matrix case studies
      // We compute this once per question and use it for both the global type
      // buckets AND the per-category-by-type / per-clientNeed-by-type buckets.
      let typeBucket = 'all';
      if (isCaseStudy) {
        const subQCount = Array.isArray(q.questions) ? q.questions.length : 0;
        if (q.caseStudyType === 'layered') {
          typeBucket = 'unfolding';
        } else if (q.caseStudyType === 'trend' || q.caseStudyType === 'bowtie') {
          typeBucket = 'standalone';
        } else if (!q.caseStudyType) {
          if (subQCount > 1) typeBucket = 'unfolding';
          else if (subQCount === 1) typeBucket = 'standalone';
        }
      }

      // Push into the global type buckets (used for the Step 1 pills when no
      // categories/clientNeeds are selected yet).
      if (typeBucket === 'unfolding') {
        unfoldingQuestionIds.push(qId);
      } else if (typeBucket === 'standalone') {
        standaloneQuestionIds.push(qId);
      }
      if (q.type === 'sata') {
        sataQuestionIds.push(qId);
      }

      if (isCaseStudy) {
        caseStudyQuestionIds.push(qId);

        // Count SATA sub-questions inside case studies for SATA total
        if (Array.isArray(q.questions)) {
          for (const subQ of q.questions) {
            if (subQ.type === 'sata') {
              // (already pushed parent qId above for the global SATA bucket)
            }
          }
        }
      }

      // Subjects tab — bucket by category AND by type-within-category
      if (q.category && isValidCategory(q.category)) {
        if (isCaseStudy) {
          subjectNgnIds.push(qId);
          perCategoryNgnIds[q.category].push(qId);
        } else {
          subjectQuestionIds.push(qId);
          perCategoryIds[q.category].push(qId);
        }
        // type-within-category bucket (Step 1 pills)
        perCategoryByType[q.category][typeBucket].push(qId);
        perCategoryByType[q.category].all.push(qId);
      }

      // Client Needs tab — bucket by clientNeed AND by type-within-clientNeed
      if (q.clientNeed && isValidClientNeed(q.clientNeed)) {
        if (isCaseStudy) {
          clientNeedNgnIds.push(qId);
          perClientNeedNgnIds[q.clientNeed].push(qId);
        } else {
          clientNeedQuestionIds.push(qId);
          perClientNeedIds[q.clientNeed].push(qId);
        }
        // type-within-clientNeed bucket (Step 1 pills)
        perClientNeedByType[q.clientNeed][typeBucket].push(qId);
        perClientNeedByType[q.clientNeed].all.push(qId);
      }
    }

    const subjectCounts = computeCounts(subjectQuestionIds);
    const subjectNgnCounts = computeCounts(subjectNgnIds);
    const clientNeedCounts = computeCounts(clientNeedQuestionIds);
    const clientNeedNgnCounts = computeCounts(clientNeedNgnIds);
    const caseStudyCounts = computeCounts(caseStudyQuestionIds);
    const allCounts = computeCounts(allQuestions.map(q => String(q._id)));

    // Compute overall NGN counts (all case studies combined)
    const allNgnCounts = computeCounts(caseStudyQuestionIds);

    // Per-subject status counts (for the Subjects tab in Create Test)
    const perCategoryStatus = {};
    const perCategoryNgnStatus = {};
    for (const cat of SUBJECT_CATEGORIES) {
      const normalCounts = computeCounts(perCategoryIds[cat]);
      const ngnCounts = computeCounts(perCategoryNgnIds[cat]);
      perCategoryStatus[cat] = {
        unused: normalCounts.unused,
        correct: normalCounts.correct,
        incorrect: normalCounts.incorrect,
        correctOnReattempt: normalCounts.correctOnReattempt,
        marked: normalCounts.marked,
        omitted: normalCounts.omitted,
        total: perCategoryIds[cat].length
      };
      perCategoryNgnStatus[cat] = {
        unused: ngnCounts.unused,
        correct: ngnCounts.correct,
        incorrect: ngnCounts.incorrect,
        correctOnReattempt: ngnCounts.correctOnReattempt,
        marked: ngnCounts.marked,
        omitted: ngnCounts.omitted,
        total: perCategoryNgnIds[cat].length
      };
    }

    // Per-clientNeed status counts (for the Client Needs tab in Create Test)
    const perClientNeedStatus = {};
    const perClientNeedNgnStatus = {};
    for (const cn of NCLEX_CLIENT_NEEDS_CATEGORIES) {
      const normalCounts = computeCounts(perClientNeedIds[cn]);
      const ngnCounts = computeCounts(perClientNeedNgnIds[cn]);
      perClientNeedStatus[cn] = {
        unused: normalCounts.unused,
        correct: normalCounts.correct,
        incorrect: normalCounts.incorrect,
        correctOnReattempt: normalCounts.correctOnReattempt,
        marked: normalCounts.marked,
        omitted: normalCounts.omitted,
        total: perClientNeedIds[cn].length
      };
      perClientNeedNgnStatus[cn] = {
        unused: ngnCounts.unused,
        correct: ngnCounts.correct,
        incorrect: ngnCounts.incorrect,
        correctOnReattempt: ngnCounts.correctOnReattempt,
        marked: ngnCounts.marked,
        omitted: ngnCounts.omitted,
        total: perClientNeedNgnIds[cn].length
      };
    }

    // Per-category-per-type status counts (used by Step 1 pills to show
    // All/Unfolding/Standalone breakdown WITHIN selected categories).
    // Shape: { [category]: { all: {unused,correct,incorrect,correctOnReattempt,total}, unfolding: {...}, standalone: {...} } }
    const perCategoryByTypeStatus = {};
    for (const cat of SUBJECT_CATEGORIES) {
      perCategoryByTypeStatus[cat] = {
        all: { ...computeCounts(perCategoryByType[cat].all), total: perCategoryByType[cat].all.length },
        unfolding: { ...computeCounts(perCategoryByType[cat].unfolding), total: perCategoryByType[cat].unfolding.length },
        standalone: { ...computeCounts(perCategoryByType[cat].standalone), total: perCategoryByType[cat].standalone.length }
      };
    }

    // Per-clientNeed-per-type status counts (same shape, keyed by clientNeed)
    const perClientNeedByTypeStatus = {};
    for (const cn of NCLEX_CLIENT_NEEDS_CATEGORIES) {
      perClientNeedByTypeStatus[cn] = {
        all: { ...computeCounts(perClientNeedByType[cn].all), total: perClientNeedByType[cn].all.length },
        unfolding: { ...computeCounts(perClientNeedByType[cn].unfolding), total: perClientNeedByType[cn].unfolding.length },
        standalone: { ...computeCounts(perClientNeedByType[cn].standalone), total: perClientNeedByType[cn].standalone.length }
      };
    }

    res.json({
      // Overall (kept for backward compat)
      unused: allCounts.unused,
      unusedNgn: allNgnCounts.unused,
      incorrect: allCounts.incorrect,
      incorrectNgn: allNgnCounts.incorrect,
      marked: allCounts.marked,
      markedNgn: allNgnCounts.marked,
      omitted: allCounts.omitted,
      omittedNgn: allNgnCounts.omitted,
      correct: allCounts.correct,
      correctNgn: allNgnCounts.correct,
      total: allQuestions.length,
      // Tab-specific: subjects — normal questions only (NGN counted separately)
      subjects: {
        ...subjectCounts,
        total: subjectQuestionIds.length
      },
      // Tab-specific: subjects NGN (case studies under subjects)
      subjectsNgn: {
        ...subjectNgnCounts,
        total: subjectNgnIds.length
      },
      // Tab-specific: client needs — normal questions only (NGN counted separately)
      clientNeeds: {
        ...clientNeedCounts,
        total: clientNeedQuestionIds.length
      },
      // Tab-specific: client needs NGN (case studies under client needs)
      clientNeedsNgn: {
        ...clientNeedNgnCounts,
        total: clientNeedNgnIds.length
      },
      // Tab-specific: case studies (all)
      caseStudies: {
        ...caseStudyCounts,
        total: caseStudyQuestionIds.length
      },
      // Per question type counts
      byType: {
        sata: {
          ...computeCounts(sataQuestionIds),
          total: [...new Set(sataQuestionIds)].length
        },
        unfolding: {
          ...computeCounts(unfoldingQuestionIds),
          total: unfoldingQuestionIds.length
        },
        standalone: {
          ...computeCounts(standaloneQuestionIds),
          total: standaloneQuestionIds.length
        }
      },
      // Per-clientNeed status breakdown (used by test creation UI to show
      // unused/correct/incorrect/correctOnReattempt counters per clientNeed category).
      // Keys are the 15 canonical clientNeed names; values are { unused, correct, incorrect, correctOnReattempt, marked, omitted, total }.
      perClientNeedStatus,
      perClientNeedNgnStatus,
      // Per-subject (category) status breakdown — same shape as perClientNeedStatus but keyed by the 13 subject categories.
      perCategoryStatus,
      perCategoryNgnStatus,
      // Per-category-per-type breakdown — used by Step 1 pills to show
      // All/Unfolding/Standalone counts WITHIN the selected categories.
      // Shape: { [category]: { all: {unused,correct,incorrect,correctOnReattempt,total}, unfolding: {...}, standalone: {...} } }
      perCategoryByTypeStatus,
      // Per-clientNeed-per-type breakdown — same shape, keyed by clientNeed
      perClientNeedByTypeStatus
    });

    // Debug log for counter verification
    console.log(`[question-status-counts] Total: ${allQuestions.length}, CaseStudies: ${caseStudyQuestionIds.length}, SATA: ${[...new Set(sataQuestionIds)].length}, Unfolding: ${unfoldingQuestionIds.length}, Standalone: ${standaloneQuestionIds.length}`);
  } catch (error) {
    console.error('Error fetching question status counts:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Mark welcome celebration as seen
// @route   POST /api/student/mark-welcome-seen
// @access  Private
const markWelcomeSeen = async (req, res) => {
  try {
    const studentId = req.user.id;
    const user = await User.findById(studentId);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    user.hasSeenWelcome = true;
    await user.save();
    res.json({ success: true, message: 'Welcome marked as seen' });
  } catch (error) {
    console.error('Error marking welcome as seen:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Dismiss a popup notification (server-side persistence across devices)
// @route   POST /api/student/dismiss-popup
// @access  Private
const dismissPopup = async (req, res) => {
  try {
    const studentId = req.user.id;
    const { popupKey } = req.body;

    if (!popupKey || typeof popupKey !== 'string') {
      return res.status(400).json({ message: 'popupKey is required' });
    }

    if (!/^[a-zA-Z0-9_\-:]+$/.test(popupKey)) {
      return res.status(400).json({ message: 'Invalid popupKey format' });
    }

    await User.findByIdAndUpdate(studentId, {
      $set: { [`dismissedPopups.${popupKey}`]: Date.now() }
    });

    res.json({ message: 'Popup dismissed' });
  } catch (error) {
    console.error('Failed to dismiss popup:', error);
    res.status(500).json({ message: 'Server error' });
  }
};

// ═══════════════════════════════════════════════════════════════════════════
// TEST RESUME / PERSISTENCY ENDPOINTS
// ═══════════════════════════════════════════════════════════════════════════

// @desc    Save test progress (create or update in_progress TestResult)
// @route   POST /api/student/save-test-progress
// @access  Private
const saveTestProgress = async (req, res) => {
  try {
    const studentId = req.user.id;
    const {
      testResultId,    // ID of the existing in_progress TestResult (if updating)
      testName,
      testType,
      testId,
      questions,
      settings,
      currentIndex,
      answers,
      caseAnswers,
      caseIndex,
      timeLeft,
      questionTimeSpent,
      markedQuestions,
      activeCaseTabByQuestion,
      tutorRevealed,
      dragSourceItems,
      dragAnswerItems,
      caseDragSourceItems,
      caseDragAnswerItems,
      chatMessages,
      dashboardReturnPath,
      examMode,
      filterMode,
      clientNeedsSelections,
      selections,
    } = req.body;

    if (!questions || !Array.isArray(questions) || questions.length === 0) {
      return res.status(400).json({ message: 'No questions provided' });
    }

    const sessionData = {
      questions,
      settings,
      currentIndex: currentIndex || 0,
      answers: answers || {},
      caseAnswers: caseAnswers || {},
      caseIndex: caseIndex || 0,
      timeLeft: timeLeft ?? null,
      questionTimeSpent: questionTimeSpent || {},
      markedQuestions: markedQuestions || {},
      activeCaseTabByQuestion: activeCaseTabByQuestion || {},
      tutorRevealed: tutorRevealed || {},
      dragSourceItems: dragSourceItems || [],
      dragAnswerItems: dragAnswerItems || [],
      caseDragSourceItems: caseDragSourceItems || {},
      caseDragAnswerItems: caseDragAnswerItems || {},
      chatMessages: chatMessages || [],
      dashboardReturnPath: dashboardReturnPath || '/dashboard',
      savedAt: Date.now(),
      examMode: examMode || null,
      filterMode: filterMode || null,
      clientNeedsSelections: clientNeedsSelections || null,
      selections: selections || null,
    };

    if (testResultId) {
      // Update existing in_progress record
      const result = await TestResult.findOneAndUpdate(
        { _id: testResultId, student: studentId, status: 'in_progress' },
        {
          $set: {
            testName: testName || settings?.testName || 'Custom Test',
            testType: testType || settings?.testType || 'practice',
            testId: testId || settings?.testId || null,
            testSessionData: sessionData,
          }
        },
        { new: true }
      );
      if (!result) {
        return res.status(404).json({ message: 'In-progress test not found or already completed' });
      }
      return res.json({ testResultId: result._id });
    } else {
      // Create new in_progress record
      // Clean up any existing in_progress results for this student (only for practice/custom tests)
      await TestResult.deleteMany({ student: studentId, status: 'in_progress', testType: { $nin: ['cat', 'assessment'] } });

      const result = new TestResult({
        student: studentId,
        testName: testName || settings?.testName || 'Custom Test',
        testType: testType || settings?.testType || 'practice',
        testId: testId || settings?.testId || null,
        date: new Date(),
        score: 0,
        totalQuestions: questions.length,
        percentage: 0,
        passed: null,
        status: 'in_progress',
        testSessionData: sessionData,
      });
      await result.save();
      return res.json({ testResultId: result._id });
    }
  } catch (error) {
    console.error('Save test progress error:', error);
    res.status(500).json({ message: 'Server error saving progress' });
  }
};

// @desc    Resume an in_progress test session
// @route   GET /api/student/resume-test/:id
// @access  Private
const resumeTestSession = async (req, res) => {
  try {
    const studentId = req.user.id;
    const testResult = await TestResult.findOne({
      _id: req.params.id,
      student: studentId,
      status: 'in_progress',
    });

    if (!testResult) {
      return res.status(404).json({ message: 'No in-progress test found' });
    }

    if (!testResult.testSessionData?.questions?.length) {
      return res.status(400).json({ message: 'Test session data is corrupted or missing' });
    }

    // Check if saved within 48 hours
    const savedAt = testResult.testSessionData.savedAt || testResult.date.getTime();
    if (Date.now() - savedAt > 48 * 60 * 60 * 1000) {
      // Expired — mark as exited so it appears in review
      testResult.status = 'exited';
      await testResult.save();
      return res.status(410).json({ message: 'Test session has expired (older than 48 hours)', testResultId: testResult._id });
    }

    res.json({
      testResultId: testResult._id,
      testSessionData: testResult.testSessionData,
    });
  } catch (error) {
    console.error('Resume test error:', error);
    res.status(500).json({ message: 'Server error resuming test' });
  }
};

// @desc    Exit a test intentionally (finalize with omitted remaining questions)
// @route   POST /api/student/exit-test/:id
// @access  Private
const exitTestSession = async (req, res) => {
  try {
    const studentId = req.user.id;
    const testResult = await TestResult.findOne({
      _id: req.params.id,
      student: studentId,
      status: 'in_progress',
    });

    if (!testResult) {
      return res.status(404).json({ message: 'No in-progress test found' });
    }

    const sessionData = testResult.testSessionData;
    const questions = sessionData?.questions || [];
    const answers = sessionData?.answers || {};
    const caseAnswers = sessionData?.caseAnswers || {};
    const settings = sessionData?.settings || {};

    // Build full answer results (same logic as submitTest frontend)
    const allResults = [];

    // Server-side answer normalization helper
    const serverNormalizeToLetter = (answer) => {
      if (answer === null || answer === undefined) return '';
      const str = String(answer).trim().toUpperCase();
      if (/^[A-Z]$/.test(str)) return str;
      const numMatch = str.match(/^(\d+)$/);
      if (numMatch) {
        const num = parseInt(numMatch[1], 10);
        if (num >= 1 && num <= 26) return String.fromCharCode(64 + num);
      }
      const optionMatch = str.match(/OPTION\s*(\d+)/i);
      if (optionMatch) {
        const num = parseInt(optionMatch[1], 10);
        if (num >= 1 && num <= 26) return String.fromCharCode(64 + num);
      }
      return str;
    };

    const isFillBlankCorrect = (userAnswer, correctAnswer) => {
      if (!userAnswer || !correctAnswer) return false;
      const acceptable = String(correctAnswer).split(';').map(a => a.trim().toLowerCase());
      return acceptable.includes(String(userAnswer).trim().toLowerCase());
    };

    const isDragDropCorrect = (userAnswer, correctAnswer) => {
      if (!userAnswer || !correctAnswer) return false;
      const normalize = (val) => {
        if (!val) return [];
        return String(val).split('|').map(v => v.trim()).filter(Boolean).sort();
      };
      const user = normalize(userAnswer);
      const correct = normalize(correctAnswer);
      return user.length === correct.length && user.every((v, i) => v === correct[i]);
    };

    questions.forEach(q => {
      if (q.type === 'case-study') {
        (q.questions || []).forEach(subQ => {
          const userAnswer = caseAnswers[subQ._id];
          let isCorrect = null; // null = omitted/unanswered

          if (userAnswer !== undefined && userAnswer !== null && userAnswer !== '' &&
              !(Array.isArray(userAnswer) && userAnswer.length === 0) &&
              !(typeof userAnswer === 'object' && !Array.isArray(userAnswer) && Object.keys(userAnswer).length === 0)) {
            // User answered this question — evaluate it
            if (subQ.type === 'multiple-choice') {
              isCorrect = serverNormalizeToLetter(userAnswer) === serverNormalizeToLetter(subQ.correctAnswer) && serverNormalizeToLetter(userAnswer) !== '';
            } else if (subQ.type === 'sata') {
              const parseArr = (v) => {
                if (Array.isArray(v)) return v.map(x => serverNormalizeToLetter(x)).filter(Boolean);
                const s = String(v);
                if (s.includes(',')) return s.split(',').map(x => serverNormalizeToLetter(x.trim())).filter(Boolean);
                if (/^[A-Za-z]+$/.test(s)) return s.toUpperCase().split('').filter(c => /[A-Z]/.test(c));
                return [serverNormalizeToLetter(v)].filter(Boolean);
              };
              const userArr = [...new Set(parseArr(userAnswer))];
              const correctArr = [...new Set(parseArr(subQ.correctAnswer))];
              const totalMarks = correctArr.length || 1;
              const correctPicked = userArr.filter(c => correctArr.includes(c)).length;
              const wrongPicked = userArr.filter(c => !correctArr.includes(c)).length;
              const earned = Math.max(0, correctPicked - wrongPicked);
              const sataEarnedMarks = earned;
              const sataTotalMarks = totalMarks;
              if (earned >= totalMarks) isCorrect = true;
              else isCorrect = false; // partial counts as incorrect (per user spec)
            } else if (subQ.type === 'fill-blank') {
              isCorrect = isFillBlankCorrect(userAnswer, subQ.correctAnswer);
            } else if (subQ.type === 'drag-drop') {
              isCorrect = isDragDropCorrect(userAnswer, subQ.correctAnswer);
            } else if (subQ.type === 'highlight') {
              isCorrect = String(userAnswer).trim() === String(subQ.correctAnswer).trim();
            } else if (subQ.type === 'hotspot') {
              isCorrect = String(userAnswer).trim() === String(subQ.correctAnswer).trim();
            } else if (subQ.type === 'bowtie') {
              // Bowtie answer is an object with 5 keys — compare each key individually
              const bowtieKeys = ['condition', 'actionLeft', 'actionRight', 'parameterLeft', 'parameterRight'];
              isCorrect = bowtieKeys.every(key => String(userAnswer?.[key] || '').trim() === String(subQ.correctAnswer?.[key] || '').trim());
            } else if (subQ.type === 'cloze-dropdown') {
              try {
                isCorrect = JSON.stringify(userAnswer) === JSON.stringify(subQ.correctAnswer);
              } catch { isCorrect = false; }
            } else if (subQ.type === 'matrix') {
              // Matrix scoring
              if (Array.isArray(userAnswer) && subQ.matrixRows?.length) {
                let totalCorrect = 0;
                let totalCells = 0;
                for (let i = 0; i < subQ.matrixRows.length; i++) {
                  const row = subQ.matrixRows[i];
                  let correctCols = Array.isArray(row.correctColumns) && row.correctColumns.length > 0
                    ? row.correctColumns : (row.correctColumn !== undefined ? [row.correctColumn] : []);
                  totalCells += correctCols.length;
                  const userCols = Array.isArray(userAnswer[i]) ? userAnswer[i] : (userAnswer[i] !== undefined ? [userAnswer[i]] : []);
                  totalCorrect += userCols.filter(c => correctCols.includes(c)).length;
                }
                if (totalCorrect === totalCells && totalCells > 0) isCorrect = true;
                else isCorrect = false; // partial counts as incorrect (per user spec)
              } else {
                isCorrect = false;
              }
            }
          }

          const sataCaseEarned = (subQ?.type === 'sata') ? sataEarnedMarks : undefined;
          const sataCaseTotal = (subQ?.type === 'sata') ? sataTotalMarks : undefined;
          const earnedMarks = sataCaseEarned !== undefined ? sataCaseEarned : (isCorrect === true ? 1 : 0); // partial counts as incorrect (per user spec)
          const totalMarks = sataCaseTotal !== undefined ? sataCaseTotal : 1;

          allResults.push({
            questionId: subQ._id,
            parentCaseStudyId: q._id,
            parentCaseStudyType: q.caseStudyType || 'layered',
            userAnswer,
            isCorrect,
            earnedMarks,
            totalMarks,
            correctAnswer: subQ.correctAnswer,
            questionText: subQ.questionText,
            questionImageUrl: subQ.questionImageUrl,
            options: subQ.options,
            type: subQ.type,
            rationale: subQ.rationale,
            rationaleImageUrl: subQ.rationaleImageUrl,
            scenario: q.scenario,
            sections: q.sections || [],
            highlightStart: subQ.highlightStart,
            highlightEnd: subQ.highlightEnd,
            clientNeed: subQ.clientNeed || q.clientNeed,
            // Backward-compat mirrors for old analytics readers
            category: subQ.clientNeed || q.clientNeed || subQ.category || q.category,
            subcategory: '',
            matrixColumns: subQ.matrixColumns,
            matrixRows: subQ.matrixRows,
            hotspotImageUrl: subQ.hotspotImageUrl,
            hotspotTargets: subQ.hotspotTargets,
            clozeTemplate: subQ.clozeTemplate,
            clozeBlanks: subQ.clozeBlanks,
            timeSpentSeconds: sessionData.questionTimeSpent?.[subQ._id] || 0,
          });
        });
      } else {
        const userAnswer = answers[q._id];
        let isCorrect = null; // null = omitted/unanswered

        if (userAnswer !== undefined && userAnswer !== null && userAnswer !== '' &&
            !(Array.isArray(userAnswer) && userAnswer.length === 0) &&
            !(typeof userAnswer === 'object' && !Array.isArray(userAnswer) && Object.keys(userAnswer).length === 0)) {
          if (q.type === 'multiple-choice') {
            isCorrect = serverNormalizeToLetter(userAnswer) === serverNormalizeToLetter(q.correctAnswer) && serverNormalizeToLetter(userAnswer) !== '';
          } else if (q.type === 'sata') {
            const parseArr = (v) => {
              if (Array.isArray(v)) return v.map(x => serverNormalizeToLetter(x)).filter(Boolean);
              const s = String(v);
              if (s.includes(',')) return s.split(',').map(x => serverNormalizeToLetter(x.trim())).filter(Boolean);
              if (/^[A-Za-z]+$/.test(s)) return s.toUpperCase().split('').filter(c => /[A-Z]/.test(c));
              return [serverNormalizeToLetter(v)].filter(Boolean);
            };
            const userArr = [...new Set(parseArr(userAnswer))];
            const correctArr = [...new Set(parseArr(q.correctAnswer))];
            const totalMarks = correctArr.length || 1;
            const correctPicked = userArr.filter(c => correctArr.includes(c)).length;
            const wrongPicked = userArr.filter(c => !correctArr.includes(c)).length;
            const earned = Math.max(0, correctPicked - wrongPicked);
            const sataEarnedMarks = earned;
            const sataTotalMarks = totalMarks;
            if (earned >= totalMarks) isCorrect = true;
            else isCorrect = false; // partial counts as incorrect (per user spec)
          } else if (q.type === 'fill-blank') {
            isCorrect = isFillBlankCorrect(userAnswer, q.correctAnswer);
          } else if (q.type === 'drag-drop') {
            isCorrect = isDragDropCorrect(userAnswer, q.correctAnswer);
          } else if (q.type === 'highlight') {
            isCorrect = String(userAnswer).trim() === String(q.correctAnswer).trim();
          } else if (q.type === 'hotspot') {
            isCorrect = String(userAnswer).trim() === String(q.correctAnswer).trim();
          } else if (q.type === 'bowtie') {
            // Bowtie answer is an object with 5 keys — compare each key individually
            const bowtieKeys = ['condition', 'actionLeft', 'actionRight', 'parameterLeft', 'parameterRight'];
            isCorrect = bowtieKeys.every(key => String(userAnswer?.[key] || '').trim() === String(q.correctAnswer?.[key] || '').trim());
          } else if (q.type === 'cloze-dropdown') {
            try {
              isCorrect = JSON.stringify(userAnswer) === JSON.stringify(q.correctAnswer);
            } catch { isCorrect = false; }
          } else if (q.type === 'matrix') {
            if (Array.isArray(userAnswer) && q.matrixRows?.length) {
              let totalCorrect = 0;
              let totalCells = 0;
              for (let i = 0; i < q.matrixRows.length; i++) {
                const row = q.matrixRows[i];
                let correctCols = Array.isArray(row.correctColumns) && row.correctColumns.length > 0
                  ? row.correctColumns : (row.correctColumn !== undefined ? [row.correctColumn] : []);
                totalCells += correctCols.length;
                const userCols = Array.isArray(userAnswer[i]) ? userAnswer[i] : (userAnswer[i] !== undefined ? [userAnswer[i]] : []);
                totalCorrect += userCols.filter(c => correctCols.includes(c)).length;
              }
              if (totalCorrect === totalCells && totalCells > 0) isCorrect = true;
              else isCorrect = false; // partial counts as incorrect (per user spec)
            } else {
              isCorrect = false;
            }
          }
        }

        const sataStandaloneEarned = (q?.type === 'sata') ? sataEarnedMarks : undefined;
        const sataStandaloneTotal = (q?.type === 'sata') ? sataTotalMarks : undefined;
        const earnedMarks = sataStandaloneEarned !== undefined ? sataStandaloneEarned : (isCorrect === true ? 1 : 0); // partial counts as incorrect (per user spec)
        const totalMarks = sataStandaloneTotal !== undefined ? sataStandaloneTotal : 1;

        allResults.push({
          questionId: q._id,
          userAnswer,
          isCorrect,
          earnedMarks,
          totalMarks,
          correctAnswer: q.correctAnswer,
          questionText: q.questionText,
          questionImageUrl: q.questionImageUrl,
          options: q.options,
          type: q.type,
          rationale: q.rationale,
          rationaleImageUrl: q.rationaleImageUrl,
          highlightStart: q.highlightStart,
          highlightEnd: q.highlightEnd,
          clientNeed: q.clientNeed,
          // Backward-compat mirrors for old analytics readers
          category: q.clientNeed || q.category,
          subcategory: '',
          matrixColumns: q.matrixColumns,
          matrixRows: q.matrixRows,
          hotspotImageUrl: q.hotspotImageUrl,
          hotspotTargets: q.hotspotTargets,
          clozeTemplate: q.clozeTemplate,
          clozeBlanks: q.clozeBlanks,
          timeSpentSeconds: sessionData.questionTimeSpent?.[q._id] || 0,
        });
      }
    });

    // Calculate score from answered questions only
    const answeredResults = allResults.filter(r => r.isCorrect !== null);
    const omittedResults = allResults.filter(r => r.isCorrect === null);
    const earnedTotal = allResults.reduce((sum, r) => sum + Number(r.earnedMarks ?? 0), 0);
    const possibleTotal = allResults.reduce((sum, r) => sum + Number(r.totalMarks ?? 1), 0) || 1;

    // Calculate time taken
    const timeLeft = sessionData.timeLeft;
    let timeTaken = 0;
    if (settings.timed && timeLeft != null) {
      timeTaken = (settings.totalQuestions * 85 - timeLeft) / 60;
    }

    // Update user tracking (seen questions, custom test tracking)
    const user = await User.findById(studentId);
    if (user) {
      if (!Array.isArray(user.customTestUsedQuestions)) user.customTestUsedQuestions = [];
      if (!Array.isArray(user.customTestOmittedQuestions)) user.customTestOmittedQuestions = [];

      for (const result of allResults) {
        const trackingId = result.parentCaseStudyId || String(result.questionId);
        if (!user.seenQuestions) user.seenQuestions = [];
        if (!user.seenQuestions.some(id => String(id) === String(trackingId))) {
          user.seenQuestions.push(trackingId);
        }

        // Track custom test questions
        const isCustomTest = !settings?.fromPreparedTest;
        if (isCustomTest) {
          if (!user.customTestUsedQuestions.some(id => String(id) === String(trackingId))) {
            user.customTestUsedQuestions.push(trackingId);
          }
          if (result.isCorrect === null) {
            if (!user.customTestOmittedQuestions.some(id => String(id) === String(trackingId))) {
              user.customTestOmittedQuestions.push(trackingId);
            }
          }
        }
      }
      await user.save();
    }

    // Update the TestResult
    testResult.status = 'exited';
    testResult.answers = allResults;
    testResult.totalQuestions = allResults.length;
    testResult.score = answeredResults.filter(r => r.isCorrect === true).length;
    testResult.totalPoints = possibleTotal;
    testResult.earnedPoints = earnedTotal;
    testResult.percentage = Math.round((earnedTotal / possibleTotal) * 100);
    testResult.passed = (earnedTotal / possibleTotal) >= 0.7;
    testResult.timeTaken = timeTaken;
    // Clear session data to free up space (answers array now has everything needed for review)
    testResult.testSessionData = undefined;

    await testResult.save();

    res.json({
      testResultId: testResult._id,
      score: testResult.score,
      totalQuestions: testResult.totalQuestions,
      percentage: testResult.percentage,
      omitted: omittedResults.length,
      answered: answeredResults.length,
    });
  } catch (error) {
    console.error('Exit test error:', error);
    res.status(500).json({ message: 'Server error exiting test' });
  }
};

// @desc    Exit a CAT/Assessment session intentionally (finalize with review)
// @route   POST /api/student/cat/exit
// @access  Private
const exitCATSession = async (req, res) => {
  try {
    const studentId = req.user.id;

    // Get CAT session from DB
    const catSession = await CatSession.findOne({ student: studentId }).sort({ createdAt: -1 }).lean();
    if (!catSession) {
      return res.status(404).json({ message: 'No active CAT session found' });
    }

    // Get the in_progress TestResult for this CAT
    const inProgressResult = await TestResult.findOne({
      student: studentId,
      status: 'in_progress',
      testType: { $in: ['cat', 'assessment'] },
    }).sort({ date: -1 });

    if (inProgressResult && catSession.answerDetails?.length > 0) {
      // Fetch full question data from DB to include rationale, options, etc.
      const Question = require('../models/Question');
      const questionIds = catSession.administered.filter(id => id);
      const dbQuestions = await Question.find({ _id: { $in: questionIds } }).lean();
      const questionMap = new Map(dbQuestions.map(q => [String(q._id), q]));

      // Build answers array from CAT session data, enriched with DB question data
      const answers = [];
      let earnedTotal = 0;
      let possibleTotal = 0;

      for (let i = 0; i < catSession.administered.length; i++) {
        const qId = catSession.administered[i];
        const detail = catSession.answerDetails[i];
        if (!detail) continue;

        const dbQ = questionMap.get(String(qId));

        answers.push({
          questionId: qId,
          userAnswer: detail.userAnswer,
          isCorrect: detail.isCorrect,
          earnedMarks: catSession.earnedMarks?.[i] ?? (detail.isCorrect === true ? 1 : 0),
          totalMarks: catSession.totalMarks?.[i] ?? 1,
          correctAnswer: detail.correctAnswer || dbQ?.correctAnswer || '',
          questionText: detail.questionText || dbQ?.questionText || '',
          questionImageUrl: detail.questionImageUrl || dbQ?.questionImageUrl || '',
          options: detail.options || dbQ?.options || [],
          type: detail.questionType || dbQ?.type || '',
          rationale: dbQ?.rationale || '',
          rationaleImageUrl: dbQ?.rationaleImageUrl || '',
          clientNeed: dbQ?.clientNeed || '',
          // Backward-compat mirrors for old analytics readers
          category: dbQ?.clientNeed || dbQ?.category || '',
          subcategory: '',
          scenario: detail.scenario || dbQ?.scenario || '',
          highlightStart: dbQ?.highlightStart,
          highlightEnd: dbQ?.highlightEnd,
          highlightSelectableWords: dbQ?.highlightSelectableWords,
          matrixColumns: dbQ?.matrixColumns,
          matrixRows: dbQ?.matrixRows,
          hotspotImageUrl: dbQ?.hotspotImageUrl,
          hotspotTargets: dbQ?.hotspotTargets,
          clozeTemplate: dbQ?.clozeTemplate,
          clozeBlanks: dbQ?.clozeBlanks,
        });

        earnedTotal += Number(catSession.earnedMarks?.[i] ?? (detail.isCorrect === true ? 1 : 0));
        possibleTotal += Number(catSession.totalMarks?.[i] ?? 1);
      }

      const timeTaken = catSession.startTime
        ? Math.round((Date.now() - new Date(catSession.startTime).getTime()) / 60000)
        : 0;

      inProgressResult.status = 'exited';
      inProgressResult.answers = answers;
      inProgressResult.totalQuestions = catSession.administered.length;
      inProgressResult.score = answers.filter(a => a.isCorrect === true).length;
      inProgressResult.totalPoints = possibleTotal;
      inProgressResult.earnedPoints = earnedTotal;
      inProgressResult.percentage = possibleTotal > 0 ? Math.round((earnedTotal / possibleTotal) * 100) : 0;
      inProgressResult.passed = null; // CAT doesn't have a simple pass/fail
      inProgressResult.timeTaken = timeTaken;
      inProgressResult.theta = catSession.theta;
      inProgressResult.se = catSession.se;

      await inProgressResult.save();

      // ── Update student's seen/incorrect/reattempt tracking ──
      // Early-exit CAT sessions also need to update the Create Test counters,
      // otherwise questions answered before exit vanish from analytics.
      try {
        const exitUser = await User.findById(studentId)
          .select('seenQuestions incorrectQuestions correctOnReattemptQuestions');
        if (exitUser) {
          if (!exitUser.seenQuestions) exitUser.seenQuestions = [];
          if (!exitUser.incorrectQuestions) exitUser.incorrectQuestions = [];
          if (!exitUser.correctOnReattemptQuestions) exitUser.correctOnReattemptQuestions = [];

          for (const ans of answers) {
            const trackId = ans.questionId;
            const trackIdStr = String(trackId);

            if (!exitUser.seenQuestions.some(id => String(id) === trackIdStr)) {
              exitUser.seenQuestions.push(trackId);
            }

            if (ans.isCorrect === true) {
              const wasIncorrect = exitUser.incorrectQuestions.some(
                item => String(item.questionId) === trackIdStr
              );
              exitUser.incorrectQuestions = exitUser.incorrectQuestions.filter(
                item => String(item.questionId) !== trackIdStr
              );
              if (wasIncorrect && !exitUser.correctOnReattemptQuestions.some(id => String(id) === trackIdStr)) {
                exitUser.correctOnReattemptQuestions.push(trackId);
              }
            } else {
              const existing = exitUser.incorrectQuestions.find(
                item => String(item.questionId) === trackIdStr
              );
              if (existing) {
                existing.attemptCount += 1;
                existing.lastAttempted = new Date();
              } else {
                exitUser.incorrectQuestions.push({
                  questionId: trackId,
                  attemptCount: 1,
                  lastAttempted: new Date()
                });
              }
              exitUser.correctOnReattemptQuestions = exitUser.correctOnReattemptQuestions.filter(
                id => String(id) !== trackIdStr
              );
            }
          }
          await exitUser.save();
        }
      } catch (trackErr) {
        console.error('[CAT exit] Failed to update seen/incorrect tracking:', trackErr.message);
      }

      // Clean up CAT session
      catSessions.delete(studentId);
      await CatSession.deleteMany({ student: studentId });

      // ── Send Clinical Performance Report (CPR) email for early-exit too ──
      // Only send if the student actually answered at least 1 question.
      if (answers.length > 0) {
        (async () => {
          try {
            const cprUser = await User.findById(studentId).select('email name');
            if (cprUser && cprUser.email) {
              const cprResult = await sendCPRReportEmail({
                to: cprUser.email,
                studentName: cprUser.name || 'there',
                testType: catSession.testType || 'cat',
                testResult: inProgressResult,
                answers
              });
              console.log(`[CPR exit] Email send to ${cprUser.email}:`, cprResult.sent ? 'OK' : `FAILED (${cprResult.reason || cprResult.error})`);
            }
          } catch (cprErr) {
            console.error('[CPR exit] Failed to send performance report email:', cprErr.message);
          }
        })();
      }

      res.json({
        testResultId: inProgressResult._id,
        questionsAnswered: catSession.administered.length,
      });
    } else {
      // No answers yet — just clean up
      if (inProgressResult) {
        inProgressResult.status = 'exited';
        inProgressResult.totalQuestions = 0;
        inProgressResult.score = 0;
        inProgressResult.percentage = 0;
        inProgressResult.passed = null;
        await inProgressResult.save();
      }

      catSessions.delete(studentId);
      await CatSession.deleteMany({ student: studentId });

      res.json({
        testResultId: inProgressResult?._id,
        questionsAnswered: 0,
      });
    }
  } catch (error) {
    console.error('Exit CAT session error:', error);
    res.status(500).json({ message: 'Server error exiting CAT session' });
  }
};

// ─── Flag a question during review ───
const flagQuestion = async (req, res) => {
  try {
    const { questionId, reason, comment, testResultId } = req.body;
    const studentId = req.user._id;

    if (!questionId || !reason) {
      return res.status(400).json({ message: 'questionId and reason are required' });
    }

    const QuestionFlag = require('../models/QuestionFlag');

    // Check if already flagged by this student
    const existing = await QuestionFlag.findOne({ questionId, studentId });
    if (existing) {
      return res.status(409).json({ message: 'You have already flagged this question', flag: existing });
    }

    const flag = new QuestionFlag({ questionId, studentId, reason, comment, testResultId });
    await flag.save();
    res.status(201).json({ message: 'Question flagged successfully', flag });
  } catch (error) {
    console.error('Error flagging question:', error);
    if (error.code === 11000) {
      return res.status(409).json({ message: 'You have already flagged this question' });
    }
    res.status(500).json({ message: 'Failed to flag question' });
  }
};

// ─── Get flags by a student ───
const getStudentFlags = async (req, res) => {
  try {
    const QuestionFlag = require('../models/QuestionFlag');
    const flags = await QuestionFlag.find({ studentId: req.user._id })
      .populate('questionId', 'questionText type clientNeed')
      .sort({ createdAt: -1 });
    res.json(flags);
  } catch (error) {
    console.error('Error fetching student flags:', error);
    res.status(500).json({ message: 'Failed to fetch flags' });
  }
};

// ─────────────────────────────────────────────────────────────────────
// Telegram group linking — issue a one-time deep-link token.
//
// The logged-in student taps "Join Telegram Group" in the dashboard →
// this creates a 15-minute single-use token in `telegramlinktokens` →
// the website opens https://t.me/<bot>?start=tk_<token> → the bot (which
// shares this database) verifies the token and links the account
// automatically. No email typing, no confusion.
// ─────────────────────────────────────────────────────────────────────
const TelegramLinkToken = require('../models/TelegramLinkToken');

const TELEGRAM_BOT_USERNAME = process.env.TELEGRAM_BOT_USERNAME || 'Nclex_keysintlbot';

// @desc    Create one-time Telegram deep-link token for the logged-in user
// @route   POST /api/student/telegram/link-token
// @access  Private
const createTelegramLinkToken = async (req, res) => {
  try {
    const user = req.user;
    if (!user || !user._id) {
      return res.status(401).json({ message: 'Not authorized' });
    }

    const token = crypto.randomBytes(24).toString('hex');
    await TelegramLinkToken.create({
      userId: user._id,
      token,
      expiresAt: new Date(Date.now() + 15 * 60 * 1000), // 15 minutes
    });

    const deepLink = `https://t.me/${TELEGRAM_BOT_USERNAME}?start=tk_${token}`;
    return res.json({ success: true, deepLink, expiresInMinutes: 15 });
  } catch (err) {
    console.error('[TELEGRAM LINK TOKEN] Error:', err.message);
    return res.status(500).json({ message: 'Could not create Telegram link. Please try again.' });
  }
};

// @desc    Has the logged-in student already connected their Telegram?
// @route   GET /api/student/telegram/link-status
// @access  Private
// Used by the dashboard button: once connected, "Join Our Telegram Group"
// flips to "View Our Telegram Group" (opens the group instead of linking).
// The group URL comes from TELEGRAM_GROUP_URL (public link or a permanent
// invite link created in Telegram group settings). Falls back to the bot's
// chat when not configured.
const TelegramLink = require('../models/TelegramLink');

const getTelegramLinkStatus = async (req, res) => {
  try {
    const user = req.user;
    if (!user || !user._id) {
      return res.status(401).json({ message: 'Not authorized' });
    }

    const link = await TelegramLink.findOne({ userId: user._id }).select('telegramUsername linkedAt wasRemoved').lean();
    // "View Our Telegram Group" button → opens the actual GROUP, not the bot DM.
    // Fallback is a permanent invite link to the group (generated via bot API).
    // Set TELEGRAM_GROUP_URL env var on Vercel to override with a different link.
    const groupUrl = (process.env.TELEGRAM_GROUP_URL || 'https://t.me/+XnrVwxYxCicyMTU0').replace(/\/+$/, '');

    return res.json({
      success: true,
      linked: Boolean(link),
      telegramUsername: link?.telegramUsername || null,
      linkedAt: link?.linkedAt || null,
      groupUrl,
    });
  } catch (err) {
    console.error('[TELEGRAM LINK STATUS] Error:', err.message);
    // Fail soft: treat as not linked so the dashboard still shows the join button
    return res.json({ success: false, linked: false, groupUrl: null });
  }
};

module.exports = {
  getDashboardStats,
  getRecentTests,
  getRecentActivity,
  registerFcmToken,
  unregisterFcmToken,
  getAvailableTests,
  getCategories,
  generateTest,
  getIncorrectQuestions,
  redoQuestion,
  getTestHistory,
  submitTest,
  getTestResult,
  getPreparedTest,
  getStudyMaterials,
  downloadMaterial,
  getPerformanceData,
  getPerformanceDataDetailed,
  getProfile,
  updateProfile,
  changePassword,
  getAssignedTests,
  startCATSession,
  submitCATAnswer,
  resumeCATSession,
  saveCATTimer,
  getCatSessionStatus,
  abandonCATSession,
  checkWeeklyReview,
  markReviewDone,
  getPublicTestReviewStatus,
  markPublicTestReviewReviewed,
  submitStudentFeedback,
  getExamSupportMessages,
  sendExamSupportMessage,
  getClientNeedsCounts,
  getQuestionStatusCounts,
  markWelcomeSeen,
  dismissPopup,
  saveTestProgress,
  resumeTestSession,
  exitTestSession,
  exitCATSession,
  flagQuestion,
  getStudentFlags,
  createTelegramLinkToken,
  getTelegramLinkStatus,
};
