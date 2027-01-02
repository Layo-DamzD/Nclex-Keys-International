const express = require('express');
const router = express.Router();
const { protect, authOnly } = require('../middleware/authMiddleware');
const {
  getDashboardStats,
  getRecentTests,
  getRecentActivity,
  registerFcmToken,
  unregisterFcmToken,
  getAvailableTests,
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
} = require('../controllers/studentController');

// ── Telegram-link gate RETIRED (owner's order) ──
// Every route below used to sit behind `requireTelegramLink`, which locked
// existing students out of the whole platform until they connected Telegram.
// Linking is now OPTIONAL: the dashboard's green "Join Telegram Group"
// button invites new website signups to connect (that is how they receive
// their group invite), while existing students use the site with no wall.
// The Telegram side no longer removes anyone for not connecting either —
// only genuinely expired subscriptions are handled by the sync watcher.
router.get('/dashboard/stats', protect, getDashboardStats);
router.get('/recent-tests', protect, getRecentTests);
router.get('/activity', protect, getRecentActivity);
router.post('/fcm-token', protect, registerFcmToken);
router.delete('/fcm-token', protect, unregisterFcmToken);
router.get('/available-tests', protect, getAvailableTests);
router.get(
  '/client-needs',
  protect,
  (req, res) => {
    const { NCLEX_CLIENT_NEEDS_CATEGORIES } = require('../constants/clientNeeds');
    res.json(NCLEX_CLIENT_NEEDS_CATEGORIES);
  }
);
router.get('/client-needs-counts', protect, getClientNeedsCounts);
router.get('/question-status-counts', protect, getQuestionStatusCounts);
router.post('/generate-test', protect, generateTest);
router.get('/incorrect-questions', protect, getIncorrectQuestions);
router.post('/redo-question', protect, redoQuestion);
router.get('/test-history', protect, getTestHistory);
router.post('/submit-test', protect, submitTest);
router.get('/test-result/:id', protect, getTestResult);
router.get('/test/:id', protect, getPreparedTest);
router.get('/study-materials', authOnly, getStudyMaterials);
router.get('/download-material', authOnly, downloadMaterial);
router.get('/performance', protect, getPerformanceData);
router.get('/performance-detailed', protect, getPerformanceDataDetailed);
router.get('/profile', protect, getProfile);
router.put('/profile', protect, updateProfile);
router.post('/change-password', protect, changePassword);
router.get('/assigned-tests', protect, getAssignedTests);
router.post('/cat/start', protect, startCATSession);
router.post('/cat/answer', protect, submitCATAnswer);
router.post('/cat/resume', protect, resumeCATSession);
router.post('/cat/save-timer', protect, saveCATTimer);
router.post('/cat/abandon', protect, abandonCATSession);
router.get('/cat/session', protect, getCatSessionStatus);
router.get('/check-weekly-review', protect, checkWeeklyReview);
router.post('/mark-review-done', protect, markReviewDone);
router.get('/public-test-review-status', protect, getPublicTestReviewStatus);
router.post('/public-test-review-reviewed', protect, markPublicTestReviewReviewed);
router.post('/feedback', protect, submitStudentFeedback);
router.get('/exam-support/messages', protect, getExamSupportMessages);
router.post('/exam-support/messages', protect, sendExamSupportMessage);
router.post('/mark-welcome-seen', protect, markWelcomeSeen);
router.post('/dismiss-popup', protect, dismissPopup);
router.post('/save-test-progress', protect, saveTestProgress);
router.get('/resume-test/:id', protect, resumeTestSession);
router.post('/exit-test/:id', protect, exitTestSession);
router.post('/cat/exit', protect, exitCATSession);
router.post('/flag-question', protect, flagQuestion);
router.get('/flags', protect, getStudentFlags);
// Telegram link flow routes — open to any logged-in student.
// The student needs to be able to call these whether or not they are linked
// (they generate the deep-link token and poll the link status).
router.post('/telegram/link-token', protect, createTelegramLinkToken);
router.get('/telegram/link-status', protect, getTelegramLinkStatus);

module.exports = router;
