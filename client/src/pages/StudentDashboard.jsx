import React, { useState, useEffect, useCallback, useRef } from 'react';
import axios from 'axios';
import { useLocation, useNavigate } from 'react-router-dom';
import { useUser } from '../context/UserContext';
import { enableStudentFcm } from '../services/firebaseMessaging';
import StudentSidebar from '../components/StudentSidebar';
import DashboardHeader from '../components/DashboardHeader';
import TelegramConnectButton from '../components/TelegramConnectButton';
import StatsCards from '../components/StatsCards';
import RecentTests from '../components/RecentTests';
import ActivityFeed from '../components/ActivityFeed';
import AvailableTests from '../components/AvailableTests';
import TestCustomization from '../components/TestCustomization';
import IncorrectQuestions from '../components/IncorrectQuestions';
import PreviousTests from '../components/PreviousTests';
import StudyMaterials from '../components/StudyMaterials';
import PerformanceAnalysis from '../components/PerformanceAnalysis';
import TopicAnalysis from '../components/TopicAnalysis';
import WeeklyReviewPopup from '../components/WeeklyReviewPopup';
import Profile from '../components/Profile';
import StudentFeedbackModal from '../components/StudentFeedbackModal';
import ExamCountdownCelebration from '../components/ExamCountdownCelebration';
import StudentNotificationPopup from '../components/StudentNotificationPopup';

const MOBILE_BREAKPOINT = 992;

// ── Unified popup dismissal helpers (shared across all popup components) ──
const POPUP_LS_PREFIX = 'popup-dismissed:';
const POPUP_SS_PREFIX = 'popup-session:';

const isPopupDismissed = (popupKey, serverDismissedPopups) => {
  // 1. Server-side (SOURCE OF TRUTH — survives device wipe, browser switch)
  if (serverDismissedPopups && typeof serverDismissedPopups === 'object' && serverDismissedPopups[popupKey]) {
    return true;
  }
  // 2. sessionStorage (survives refresh, cleared on tab close)
  try {
    if (sessionStorage.getItem(`${POPUP_SS_PREFIX}${popupKey}`) === 'true') return true;
  } catch {}
  // 3. localStorage (survives everything including browser restart)
  try {
    if (localStorage.getItem(`${POPUP_LS_PREFIX}${popupKey}`) === 'true') return true;
  } catch {}
  return false;
};

const dismissPopupServer = async (popupKey) => {
  try {
    const token = localStorage.getItem('token');
    if (!token) return;
    await axios.post('/api/student/dismiss-popup', { popupKey }, {
      headers: { Authorization: `Bearer ${token}` }
    });
  } catch (err) {
    // Silent fail — server persistence is best-effort
  }
};

const dismissPopup = (popupKey) => {
  try { sessionStorage.setItem(`${POPUP_SS_PREFIX}${popupKey}`, 'true'); } catch {}
  try { localStorage.setItem(`${POPUP_LS_PREFIX}${popupKey}`, 'true'); } catch {}
  dismissPopupServer(popupKey);
};

const StudentDashboard = () => {
  const { user, loading, refreshUser } = useUser(); // get user from context
  const location = useLocation();
  const navigate = useNavigate();
  const [activeSection, setActiveSection] = useState('dashboard');
  const [isMobileViewport, setIsMobileViewport] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth <= MOBILE_BREAKPOINT : false
  );
  const [sidebarCollapsed, setSidebarCollapsed] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth <= MOBILE_BREAKPOINT : false
  );
  const [daysUntilExam, setDaysUntilExam] = useState('');
  const [daysUntilExamCount, setDaysUntilExamCount] = useState(null);
  const [showFeedbackModal, setShowFeedbackModal] = useState(false);
  const [showExamCelebration, setShowExamCelebration] = useState(false);
  const [examCelebrationDismissed, setExamCelebrationDismissed] = useState(false);
  const [unreadNotificationCount, setUnreadNotificationCount] = useState(0);
  const [notificationItems, setNotificationItems] = useState([]);
  const [showPreparedTestAlert, setShowPreparedTestAlert] = useState(false);
  const [preparedTestCount, setPreparedTestCount] = useState(0);
  const [showWelcomeCelebration, setShowWelcomeCelebration] = useState(false);
  const [subscriptionDaysLeft, setSubscriptionDaysLeft] = useState(null);
  const [showPublicTestPrompt, setShowPublicTestPrompt] = useState(false);
  const [publicTestSubmittedAtIso, setPublicTestSubmittedAtIso] = useState('');
  const [publicReviewResultId, setPublicReviewResultId] = useState('');

  // Calculate days until exam based on user.examDate
  useEffect(() => {
    if (user?.examDate) {
      const examDate = new Date(user.examDate);
      const today = new Date();
      const diffTime = examDate - today;
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      setDaysUntilExamCount(diffDays);
      setDaysUntilExam(diffDays > 0 ? `${diffDays} days until exam` : 'Exam passed');
    } else {
      setDaysUntilExamCount(null);
      setDaysUntilExam('No exam date set');
    }
  }, [user?.examDate]);

  useEffect(() => {
    const startRaw = user?.subscriptionStartDate || user?.createdAt;
    if (!startRaw) {
      setSubscriptionDaysLeft(null);
      return;
    }
    const startDate = new Date(startRaw);
    if (Number.isNaN(startDate.getTime())) {
      setSubscriptionDaysLeft(null);
      return;
    }

    const today = new Date();
    const startOfToday = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    const startOfPayment = new Date(startDate.getFullYear(), startDate.getMonth(), startDate.getDate());
    const elapsedDays = Math.max(0, Math.floor((startOfToday.getTime() - startOfPayment.getTime()) / (1000 * 60 * 60 * 24)));
    const daysLeft = Math.max(0, 30 - elapsedDays);
    setSubscriptionDaysLeft(daysLeft);
  }, [user?.subscriptionStartDate, user?.createdAt]);

  useEffect(() => {
    if (loading) return;
    if (activeSection !== 'dashboard') return;
    if (daysUntilExamCount == null || daysUntilExamCount > 5 || daysUntilExamCount < 0) return;
    if (showExamCelebration || examCelebrationDismissed) return;

    setShowExamCelebration(true);
  }, [loading, activeSection, daysUntilExamCount, showExamCelebration, examCelebrationDismissed]);

  useEffect(() => {
    if (daysUntilExamCount == null || daysUntilExamCount > 5 || daysUntilExamCount < 0) {
      // Re-allow celebration popup if exam date changes to within 5 days
      // but only if it hasn't been explicitly dismissed this exam cycle
      setExamCelebrationDismissed(false);
    }
  }, [daysUntilExamCount, user?._id]);

  const handleCloseExamCelebration = useCallback(() => {
    setShowExamCelebration(false);
    setExamCelebrationDismissed(true);
    const key = `exam-celebration-dismissed:${user?._id || 'anon'}`;
    dismissPopup(key);
  }, [user?._id]);

  useEffect(() => {
    if (!showExamCelebration) return undefined;
    // Parent-side failsafe close (avoids timer reset issues inside heavy animation component).
    const timerId = window.setTimeout(() => {
      handleCloseExamCelebration();
    }, 15000);
    return () => window.clearTimeout(timerId);
  }, [showExamCelebration, handleCloseExamCelebration]);

  const toggleSidebar = () => {
    setSidebarCollapsed((prev) => !prev);
  };

  const handleSectionChange = useCallback((sectionId) => {
    setActiveSection(sectionId);
    if (isMobileViewport) {
      setSidebarCollapsed(true);
    }
  }, [isMobileViewport]);

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;

    const handleResize = () => {
      const mobile = window.innerWidth <= MOBILE_BREAKPOINT;
      setIsMobileViewport((prevMobile) => {
        if (prevMobile !== mobile) {
          setSidebarCollapsed(mobile);
        }
        return mobile;
      });
    };

    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
    const handleSectionEvent = (event) => {
      if (event?.detail) {
        handleSectionChange(event.detail);
      }
    };

    window.addEventListener('student-dashboard:set-section', handleSectionEvent);
    return () => window.removeEventListener('student-dashboard:set-section', handleSectionEvent);
  }, [handleSectionChange]);

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const section = params.get('section');
    if (section) {
      handleSectionChange(section);
    }
  }, [location.search, handleSectionChange]);

  useEffect(() => {
    if (loading) return undefined;

    const handleFocus = () => {
      refreshUser();
    };

    // Poll user every 60s (reduced from 20s to reduce popup re-trigger potential)
    const intervalId = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        refreshUser();
      }
    }, 60000);

    window.addEventListener('focus', handleFocus);

    return () => {
      window.clearInterval(intervalId);
      window.removeEventListener('focus', handleFocus);
    };
  }, [loading, refreshUser]);

  useEffect(() => {
    if (loading || !user) return undefined;

    let disposed = false;
    let unsubscribeForeground = null;

    const setupFcm = async () => {
      try {
        const authToken = localStorage.getItem('token');
        if (!authToken) return;

        const result = await enableStudentFcm({
          authToken
        });

        if (!disposed && typeof result?.unsubscribe === 'function') {
          unsubscribeForeground = result.unsubscribe;
        }
      } catch (error) {
        console.error('FCM setup failed:', error);
      }
    };

    setupFcm();

    return () => {
      disposed = true;
      if (typeof unsubscribeForeground === 'function') {
        unsubscribeForeground();
      }
    };
  }, [loading, user?._id]);


  // Use a ref so the prepared-test check only fires ONCE per session mount
  const preparedTestCheckedRef = useRef(false);
  const preparedTestPopupKeyRef = useRef('');

  const dismissPreparedTestPopup = () => {
    const key = preparedTestPopupKeyRef.current;
    if (key) dismissPopup(key);
    setShowPreparedTestAlert(false);
  };

  useEffect(() => {
    if (loading || !user?._id) return;
    if (preparedTestCheckedRef.current) return;
    preparedTestCheckedRef.current = true;

    let mounted = true;
    const checkPreparedTests = async () => {
      try {
        const token = localStorage.getItem('token');
        if (!token) return;
        const response = await axios.get('/api/student/available-tests', {
          headers: { Authorization: `Bearer ${token}` }
        });
        const data = response.data;
        const availableTests = Array.isArray(data.tests) ? data.tests : (Array.isArray(data) ? data : []);
        if (!mounted || availableTests.length === 0) return;
        setPreparedTestCount(availableTests.length);

        // Build a popup key based on the latest test creation date
        // This way the popup re-appears when admin creates new tests
        const latestTestDate = availableTests
          .map(t => new Date(t.createdAt).getTime())
          .sort((a, b) => b - a)[0];
        const popupKey = `prepared-test-alert:${user._id}:${latestTestDate}`;
        preparedTestPopupKeyRef.current = popupKey;

        // Check if already dismissed for this specific batch of tests
        const serverDismissed = user?.dismissedPopups;
        if (isPopupDismissed(popupKey, serverDismissed)) return;

        // Also check localStorage as fallback
        if (localStorage.getItem(POPUP_LS_PREFIX + popupKey)) return;

        setShowPreparedTestAlert(true);
      } catch (error) {
        console.error('Failed to check prepared tests:', error);
      }
    };

    checkPreparedTests();
    return () => {
      mounted = false;
    };
  }, [loading, user?._id, user?.dismissedPopups]);

  // Show welcome celebration only once per user (stored in database)
  const welcomeCheckedRef = useRef(false);
  useEffect(() => {
    if (loading || !user?._id) return;
    if (welcomeCheckedRef.current) return;
    welcomeCheckedRef.current = true;

    // Check if user has already seen welcome (from database via login response)
    if (user.hasSeenWelcome) {
      const welcomeKey = `welcome-seen:${user._id}`;
      dismissPopup(welcomeKey);
      return;
    }

    // Also check server-side dismissedPopups + localStorage
    const welcomeKey = `welcome-seen:${user._id}`;
    const serverDismissed = user?.dismissedPopups;
    if (isPopupDismissed(welcomeKey, serverDismissed)) return;

    setShowWelcomeCelebration(true);
  }, [loading, user?._id, user?.hasSeenWelcome, user?.dismissedPopups]);

  // Mark welcome as seen when user dismisses it
  const handleWelcomeClose = async () => {
    const welcomeKey = `welcome-seen:${user._id}`;
    dismissPopup(welcomeKey);
    setShowWelcomeCelebration(false);
    try {
      const token = localStorage.getItem('token');
      if (token) {
        await axios.post('/api/student/mark-welcome-seen', {}, {
          headers: { Authorization: `Bearer ${token}` }
        }).catch(() => {});
      }
    } catch (error) {
      console.error('Failed to mark welcome as seen:', error);
    }
  };

  const publicTestCheckedRef = useRef(false);
  useEffect(() => {
    if (loading || !user?._id) return;
    if (publicTestCheckedRef.current) return;
    publicTestCheckedRef.current = true;

    // PRIMARY CHECK: server-side dismissedPopups
    const serverDismissed = user?.dismissedPopups;

    let mounted = true;
    const loadPublicReviewStatus = async () => {
      try {
        const token = localStorage.getItem('token');
        if (!token) return;
        const response = await axios.get('/api/student/public-test-review-status', {
          headers: { Authorization: `Bearer ${token}` }
        });
        if (!mounted) return;

        const submittedAt = response?.data?.submittedAt ? new Date(response.data.submittedAt) : null;
        if (!response?.data?.hasReview || !submittedAt || Number.isNaN(submittedAt.getTime())) {
          setPublicTestSubmittedAtIso('');
          setPublicReviewResultId('');
          setShowPublicTestPrompt(false);
          return;
        }

        const submittedAtIso = submittedAt.toISOString();
        setPublicTestSubmittedAtIso(submittedAtIso);
        setPublicReviewResultId(String(response?.data?.reviewResultId || ''));

        if (!response?.data?.needsPrompt) {
          setShowPublicTestPrompt(false);
          return;
        }

        // Check dismissal: server-side first, then local
        const deferredKey = `public-test-later:${user._id}:${submittedAtIso}`;
        if (isPopupDismissed(deferredKey, serverDismissed)) return;
        // Migrate legacy key
        try {
          if (localStorage.getItem(`student-public-test-later:${user._id}:${submittedAtIso}`) === 'later') {
            dismissPopup(deferredKey);
            return;
          }
        } catch {}

        setShowPublicTestPrompt(true);
      } catch (error) {
        console.error('Failed to load public test review status:', error);
      }
    };

    loadPublicReviewStatus();
    return () => {
      mounted = false;
    };
  }, [loading, user?._id, user?.dismissedPopups]);

  if (loading) return <div>Loading dashboard...</div>;

  return (
    <div className="student-dashboard-shell" style={{ display: 'flex', minHeight: '100vh' }}>
      {isMobileViewport && !sidebarCollapsed && (
        <button
          type="button"
          className="student-sidebar-overlay"
          onClick={toggleSidebar}
          aria-label="Close sidebar"
        />
      )}
      <StudentSidebar
        activeSection={activeSection}
        onSectionChange={handleSectionChange}
        collapsed={sidebarCollapsed}
        toggleSidebar={toggleSidebar}
        user={user || {}}
        isMobileViewport={isMobileViewport}
      />
      
       <WeeklyReviewPopup disabled={showExamCelebration} />
      <ExamCountdownCelebration
        open={showExamCelebration}
        onClose={handleCloseExamCelebration}
        programName={user?.program || 'NCLEX Program'}
        durationMs={15000}
        countdownDays={daysUntilExamCount}
        celebrationVideoUrl={import.meta.env.VITE_CELEBRATION_VIDEO_URL || 'https://www.youtube.com/watch?v=7ILVwUsfrAc'}
      />
      <StudentNotificationPopup
        enabled={Boolean(user)}
        blocked={showExamCelebration}
        userId={user?._id || user?.id}
        onUnreadCountChange={setUnreadNotificationCount}
        onNotificationListChange={setNotificationItems}
      />
      <StudentFeedbackModal open={showFeedbackModal} onClose={() => setShowFeedbackModal(false)} />

      {showPreparedTestAlert && (
        <div className="student-notification-popup-overlay" role="dialog" aria-modal="true" aria-label="Prepared tests available">
          <div className="student-notification-popup-backdrop" onClick={() => {
                  dismissPreparedTestPopup();
                  setShowPreparedTestAlert(false);
                }} />
          <div className="student-notification-popup-card">
            <div className="student-notification-popup-header">
              <div className="student-notification-popup-icon"><i className="fas fa-bell" /></div>
              <div>
                <div className="student-notification-popup-eyebrow">Tutor Update</div>
                <h3>Prepared test is ready</h3>
              </div>
              <button type="button" className="student-notification-popup-close" onClick={() => {
                  dismissPreparedTestPopup();
                  setShowPreparedTestAlert(false);
                }} aria-label="Close">
                <i className="fas fa-times" />
              </button>
            </div>
            <div className="student-notification-popup-body">
              <p>Your tutor has prepared {preparedTestCount > 1 ? `${preparedTestCount} tests` : 'a test'} for you. Open <strong>Take Prepared Test</strong> to start now.</p>
            </div>
            <div className="student-notification-popup-footer">
              <button type="button" className="btn btn-outline-secondary" onClick={() => {
                  dismissPreparedTestPopup();
                  setShowPreparedTestAlert(false);
                }}>Later</button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => {
                  dismissPreparedTestPopup();
                  setShowPreparedTestAlert(false);
                  handleSectionChange('prepared-tests');
                }}
              >Open Prepared Tests</button>
            </div>
          </div>
        </div>
      )}

      {showWelcomeCelebration && (
        <div className="student-notification-popup-overlay" role="dialog" aria-modal="true" aria-label="Welcome celebration">
          <div className="student-notification-popup-backdrop" onClick={handleWelcomeClose} />
          <div className="student-notification-popup-card">
            <div className="student-notification-popup-header">
              <div className="student-notification-popup-icon"><i className="fas fa-champagne-glasses" /></div>
              <div>
                <div className="student-notification-popup-eyebrow">🎉 Welcome</div>
                <h3>We are happy to have you on-board!</h3>
              </div>
              <button type="button" className="student-notification-popup-close" onClick={handleWelcomeClose} aria-label="Close">
                <i className="fas fa-times" />
              </button>
            </div>
            <div className="student-notification-popup-body">
              <p>Pop champagne 🍾 — your NCLEX journey starts here. We are excited to support your success.</p>
            </div>
            <div className="student-notification-popup-footer">
              <button type="button" className="btn btn-primary" onClick={handleWelcomeClose}>Let&apos;s Go</button>
            </div>
          </div>
        </div>
      )}

      {showPublicTestPrompt && (
        <div className="student-notification-popup-overlay" role="dialog" aria-modal="true" aria-label="Public test result available">
          <div
            className="student-notification-popup-backdrop"
            onClick={() => {
              if (publicTestSubmittedAtIso) {
                dismissPopup(`public-test-later:${user._id}:${publicTestSubmittedAtIso}`);
                try { localStorage.setItem(`student-public-test-later:${user._id}:${publicTestSubmittedAtIso}`, 'later'); } catch {}
              }
              setShowPublicTestPrompt(false);
            }}
          />
          <div className="student-notification-popup-card">
            <div className="student-notification-popup-header">
              <div className="student-notification-popup-icon"><i className="fas fa-chart-line" /></div>
              <div>
                <div className="student-notification-popup-eyebrow">Public Test</div>
                <h3>See your public test result here</h3>
              </div>
            </div>
            <div className="student-notification-popup-body">
              <p>Your pre-signup public test result is ready. Review it now in full exam-style format.</p>
            </div>
            <div className="student-notification-popup-footer">
              <button
                type="button"
                className="btn btn-outline-secondary"
                onClick={() => {
                  if (publicTestSubmittedAtIso) {
                    dismissPopup(`public-test-later:${user._id}:${publicTestSubmittedAtIso}`);
                    try { localStorage.setItem(`student-public-test-later:${user._id}:${publicTestSubmittedAtIso}`, 'later'); } catch {}
                  }
                  setShowPublicTestPrompt(false);
                }}
              >
                See later
              </button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={async () => {
                  const token = localStorage.getItem('token');
                  if (token) {
                    try {
                      await axios.post('/api/student/public-test-review-reviewed', {}, {
                        headers: { Authorization: `Bearer ${token}` }
                      });
                    } catch (error) {
                      console.error('Failed to mark public test review as reviewed:', error);
                    }
                  }
                  if (publicTestSubmittedAtIso) {
                    localStorage.removeItem(`student-public-test-later:${user._id}:${publicTestSubmittedAtIso}`);
                  }
                  setShowPublicTestPrompt(false);
                  if (publicReviewResultId) {
                    navigate(`/test-review/${publicReviewResultId}`);
                  } else {
                    navigate('/dashboard?section=previous-tests');
                  }
                }}
              >
                Review now
              </button>
            </div>
          </div>
        </div>
      )}

      {!isMobileViewport && sidebarCollapsed && (
        <button
          onClick={toggleSidebar}
          type="button"
          className="student-sidebar-floating-open-btn"
          style={{
            position: 'fixed',
            left: '12px',
            top: '12px',
            zIndex: 1105
          }}
        >
          <i className="fas fa-bars"></i>
        </button>
      )}

      <main
        className={`main-content ${isMobileViewport ? 'mobile-main-content' : ''}`}
        style={{
          flex: 1,
          marginLeft: isMobileViewport ? '0' : (sidebarCollapsed ? '0' : '260px'),
          transition: 'margin-left 0.3s'
        }}
      >
        <DashboardHeader
          userName={user?.name || 'Student'}
          daysUntilExam={daysUntilExam}
          toggleMobileSidebar={toggleSidebar}
          unreadNotificationCount={unreadNotificationCount}
          notificationItems={notificationItems}
          onOpenFeedback={() => setShowFeedbackModal(true)}
          onOpenNotifications={() => {
            if (isMobileViewport && !sidebarCollapsed) {
              setSidebarCollapsed(true);
            }
          }}
        />

        {/* One-tap Telegram group connect (auto-links via deep-link token) */}
        <div style={{ padding: '0 22px' }}>
          <TelegramConnectButton />
        </div>

        {activeSection === 'dashboard' && (
          <div id="dashboard" className="content-section active">
            {subscriptionDaysLeft !== null && subscriptionDaysLeft >= 0 && (
              <div className="alert alert-warning" style={{ fontWeight: 800, fontSize: '1.05rem', borderWidth: '2px' }}>
                Your subscription ends in {subscriptionDaysLeft} day{subscriptionDaysLeft === 1 ? '' : 's'}.
              </div>
            )}
            <StatsCards />
            <div className="row">
              <div className="col-lg-8">
                <div className="progress-container">
                  <h4 className="mb-4">Recent Tests</h4>
                  <RecentTests />
                </div>
              </div>
              <div className="col-lg-4">
                <div className="progress-container">
                  <h4 className="mb-4">Recent Activity</h4>
                  <ActivityFeed />
                </div>
              </div>
            </div>
          </div>
        )}

        {activeSection === 'prepared-tests' && (
          <div id="prepared-tests" className="content-section active">
            <AvailableTests />
          </div>
        )}
        {activeSection === 'create-test' && (
          <div id="create-test" className="content-section active">
            <TestCustomization />
          </div>
        )}
        {activeSection === 'previous-tests' && (
          <div id="previous-tests" className="content-section active">
            <PreviousTests />
          </div>
        )}
        {activeSection === 'incorrect-questions' && (
          <div id="incorrect-questions" className="content-section active">
            <IncorrectQuestions />
          </div>
        )}
        {activeSection === 'performance' && (
          <div id="performance" className="content-section active">
            <PerformanceAnalysis />
          </div>
        )}
        {activeSection === 'topic-analysis' && (
          <div id="topic-analysis" className="content-section active">
            <TopicAnalysis />
          </div>
        )}
        {activeSection === 'materials' && (
          <div id="materials" className="content-section active">
            <StudyMaterials />
          </div>
        )}
        {activeSection === 'profile' && (
          <div id="profile" className="content-section active">
            <Profile />
          </div>
        )}
      </main>
    </div>
  );
};

export default StudentDashboard;
