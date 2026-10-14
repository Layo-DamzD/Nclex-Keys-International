const express = require('express');
const router = express.Router();
const { protect, authOnly, requireTelegramLink } = require('../middleware/authMiddleware');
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

router.get('/dashboard/stats', protect, requireTelegramLink, getDashboardStats);
router.get('/recent-tests', protect, requireTelegramLink, getRecentTests);
router.get('/activity', protect, requireTelegramLink, getRecentActivity);
router.post('/fcm-token', protect, requireTelegramLink, registerFcmToken);
router.delete('/fcm-token', protect, requireTelegramLink, unregisterFcmToken);
router.get('/available-tests', protect, requireTelegramLink, getAvailableTests);
router.get(
  '/client-needs',
  protect,
  requireTelegramLink,
  (req, res) => {
    const { NCLEX_CLIENT_NEEDS_CATEGORIES } = require('../constants/clientNeeds');
    res.json(NCLEX_CLIENT_NEEDS_CATEGORIES);
  }
);
router.get('/client-needs-counts', protect, requireTelegramLink, getClientNeedsCounts);
router.get('/question-status-counts', protect, requireTelegramLink, getQuestionStatusCounts);
router.post('/generate-test', protect, requireTelegramLink, generateTest);
router.get('/incorrect-questions', protect, requireTelegramLink, getIncorrectQuestions);
router.post('/redo-question', protect, requireTelegramLink, redoQuestion);
router.get('/test-history', protect, requireTelegramLink, getTestHistory);
router.post('/submit-test', protect, requireTelegramLink, submitTest);
router.get('/test-result/:id', protect, requireTelegramLink, getTestResult);
router.get('/test/:id', protect, requireTelegramLink, getPreparedTest);
router.get('/study-materials', authOnly, getStudyMaterials);
router.get('/download-material', authOnly, downloadMaterial);
router.get('/performance', protect, requireTelegramLink, getPerformanceData);
router.get('/performance-detailed', protect, requireTelegramLink, getPerformanceDataDetailed);
router.get('/profile', protect, requireTelegramLink, getProfile);
router.put('/profile', protect, requireTelegramLink, updateProfile);
router.post('/change-password', protect, requireTelegramLink, changePassword);
router.get('/assigned-tests', protect, requireTelegramLink, getAssignedTests);
router.post('/cat/start', protect, requireTelegramLink, startCATSession);
router.post('/cat/answer', protect, requireTelegramLink, submitCATAnswer);
router.post('/cat/resume', protect, requireTelegramLink, resumeCATSession);
router.post('/cat/save-timer', protect, requireTelegramLink, saveCATTimer);
router.post('/cat/abandon', protect, requireTelegramLink, abandonCATSession);
router.get('/cat/session', protect, requireTelegramLink, getCatSessionStatus);
router.get('/check-weekly-review', protect, requireTelegramLink, checkWeeklyReview);
router.post('/mark-review-done', protect, requireTelegramLink, markReviewDone);
router.get('/public-test-review-status', protect, requireTelegramLink, getPublicTestReviewStatus);
router.post('/public-test-review-reviewed', protect, requireTelegramLink, markPublicTestReviewReviewed);
router.post('/feedback', protect, requireTelegramLink, submitStudentFeedback);
router.get('/exam-support/messages', protect, requireTelegramLink, getExamSupportMessages);
router.post('/exam-support/messages', protect, requireTelegramLink, sendExamSupportMessage);
router.post('/mark-welcome-seen', protect, requireTelegramLink, markWelcomeSeen);
router.post('/dismiss-popup', protect, requireTelegramLink, dismissPopup);
router.post('/save-test-progress', protect, requireTelegramLink, saveTestProgress);
router.get('/resume-test/:id', protect, requireTelegramLink, resumeTestSession);
router.post('/exit-test/:id', protect, requireTelegramLink, exitTestSession);
router.post('/cat/exit', protect, requireTelegramLink, exitCATSession);
router.post('/flag-question', protect, requireTelegramLink, flagQuestion);
router.get('/flags', protect, requireTelegramLink, getStudentFlags);
// Telegram link flow routes — intentionally NOT gated by requireTelegramLink.
// The student needs to be able to call these BEFORE their account is linked
// (otherwise the gate is impossible to satisfy — chicken-and-egg).
router.post('/telegram/link-token', protect, createTelegramLinkToken);
router.get('/telegram/link-status', protect, getTelegramLinkStatus);

module.exports = router;
