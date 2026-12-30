import React, { useCallback, useEffect, useState } from 'react';
import { useLocation, useSearchParams } from 'react-router-dom';
import axios from 'axios';
import AdminSidebar from '../components/AdminSidebar';
import AdminStats from '../components/admin/AdminStats';
import QuickActions from '../components/admin/QuickActions';
import RecentQuestions from '../components/admin/RecentQuestions';
import ManageQuestions from '../components/admin/ManageQuestions';
import UploadQuestion from '../components/admin/UploadQuestion';
import DraftQuestions from '../components/admin/DraftQuestions';
import CaseStudyBuilder from '../components/admin/CaseStudyBuilder';
import CreateTest from '../components/admin/CreateTest';
import LandingPageStudio from '../components/admin/LandingPageStudio';
import UsageAnalytics from '../components/admin/UsageAnalytics';
import CategoryStats from '../components/admin/CategoryStats';
import AllStudents from '../components/admin/AllStudents';
import ProgressReport from '../components/admin/ProgressReport';
import ContentManagement from '../components/admin/ContentManagement';
import SystemLogs from '../components/admin/SystemLogs';
import StudentFeedback from '../components/admin/StudentFeedback';
import AdminApproval from '../components/admin/AdminApproval';
import FaceVerificationManagement from '../components/admin/FaceVerificationManagement';
import FaceVerifyLogcat from '../components/admin/FaceVerifyLogcat';
import ExamSupportChat from '../components/admin/ExamSupportChat';
import AdminSettings from '../components/admin/AdminSettings';
import FlaggedQuestions from '../components/admin/FlaggedQuestions';
import ReviewedQuestions from '../components/admin/ReviewedQuestions';
import PwaInstallButton from '../components/PwaInstallButton';
import { useAppTheme } from '../context/AppThemeContext';
import './AdminDashboard.css';

const MOBILE_BREAKPOINT = 992;

// Section-aware page header. The static "Welcome to ..." hero rendered on
// EVERY section, so e.g. clicking Edit on a question landed on a page that
// still said "Welcome to ... Admin" with the form below the fold — admins
// read that as "Edit dumped me back at the just-logged-in screen". The
// overview keeps the welcome title; every other section shows its own name.
const SECTION_HEADERS = {
  questions: 'Manage Questions',
  upload: 'Upload / Edit Questions',
  'draft-questions': 'Draft Questions',
  'case-studies': 'Case Studies',
  'create-test': 'Create Test',
  'landing-page': 'Landing Page Studio',
  analytics: 'Usage Analytics',
  'category-stats': 'Category Statistics',
  'all-students': 'All Students',
  'progress-report': 'Progress Reports',
  'content-management': 'Content Management',
  'exam-support': 'Exam Support Chat',
  'admin-approval': 'Admin Approvals',
  'face-verification': 'Face Verification',
  'face-verify-logcat': 'Face Verify Logcat',
  'flagged-questions': 'Flagged Questions',
  'reviewed-questions': 'Reviewed Questions',
  logs: 'System Logs',
  'student-feedback': 'Student Feedback'
};

const AdminDashboard = () => {
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const [activeSection, setActiveSection] = useState(() => {
    // Initialize from URL query param
    const sectionParam = searchParams.get('section') || 'dashboard';
    // Handle case-studies/edit/:id pattern
    if (sectionParam.startsWith('case-studies')) {
      return 'case-studies';
    }
    return sectionParam;
  });
  const [caseStudyEditId, setCaseStudyEditId] = useState(() => {
    // Extract case study edit ID from URL or location state
    const sectionParam = searchParams.get('section') || '';
    if (sectionParam.startsWith('case-studies/edit/')) {
      return sectionParam.replace('case-studies/edit/', '');
    }
    return location?.state?.caseStudyId || null;
  });
  const [isMobileViewport, setIsMobileViewport] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth <= MOBILE_BREAKPOINT : false
  );
  const [sidebarCollapsed, setSidebarCollapsed] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth <= MOBILE_BREAKPOINT : false
  );
  const [now, setNow] = useState(() => new Date());
  const user = JSON.parse(sessionStorage.getItem('adminUser') || '{}');
  const userRole = user.role;
  const [sidebarBadges, setSidebarBadges] = useState({});
  const [sidebarTheme, setSidebarTheme] = useState(() =>
    localStorage.getItem('nclexkeys:admin-sidebar-theme') || 'purple'
  );
  const { isGreyMode, toggleGreyMode } = useAppTheme();

  const handleSidebarThemeChange = useCallback((theme) => {
    setSidebarTheme(theme);
    localStorage.setItem('nclexkeys:admin-sidebar-theme', theme);
  }, []);

  const toggleSidebar = () => setSidebarCollapsed((prev) => !prev);

  const handleSectionChange = useCallback(
    (sectionId) => {
      setActiveSection(sectionId);
      setCaseStudyEditId(null); // Clear edit ID when changing sections
      if (isMobileViewport) {
        setSidebarCollapsed(true);
      }
    },
    [isMobileViewport]
  );

  // Listen for URL changes and keep activeSection in sync with ?section=
  // BUGFIX (draft Edit button dead): this effect used to handle ONLY
  // case-studies* params, so navigations like DraftQuestions' Edit ->
  // /admin/dashboard?section=upload updated the URL but the dashboard stayed
  // on the old section and nothing visibly happened. Now every ?section=
  // change switches the active section (case-studies keeps its special
  // edit-id handling).
  useEffect(() => {
    const sectionParam = searchParams.get('section') || 'dashboard';
    if (sectionParam.startsWith('case-studies/edit/')) {
      const editId = sectionParam.replace('case-studies/edit/', '');
      setActiveSection('case-studies');
      setCaseStudyEditId(editId);
    } else if (sectionParam.startsWith('case-studies')) {
      setActiveSection('case-studies');
      setCaseStudyEditId(location?.state?.caseStudyId || null);
    } else {
      setActiveSection(sectionParam);
      setCaseStudyEditId(null);
    }
  }, [searchParams, location.state]);

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 60000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (userRole !== 'superadmin') {
      setSidebarBadges({});
      return;
    }

    let mounted = true;

    const fetchSidebarBadges = async () => {
      try {
        const token = sessionStorage.getItem('adminToken');
        if (!token) return;

        const [adminsRes, feedbackRes, supportRes, flagsRes] = await Promise.all([
          axios.get('/api/admin/users/admins', {
            headers: { Authorization: `Bearer ${token}` }
          }),
          axios.get('/api/admin/feedback', {
            headers: { Authorization: `Bearer ${token}` }
          }),
          axios.get('/api/admin/exam-support/conversations', {
            headers: { Authorization: `Bearer ${token}` }
          }),
          axios.get('/api/admin/flags?resolved=false', {
            headers: { Authorization: `Bearer ${token}` }
          })
        ]);

        const admins = Array.isArray(adminsRes.data) ? adminsRes.data : [];
        const feedback = Array.isArray(feedbackRes.data) ? feedbackRes.data : [];
        const supportConversations = Array.isArray(supportRes.data) ? supportRes.data : [];
        const flagsData = flagsRes.data || {};

        const pendingApprovals = admins.filter(
          (item) => item?.role !== 'superadmin' && item?.approved !== true
        ).length;

        const unreadFeedback = feedback.filter(
          (item) => String(item?.status || '').toLowerCase() === 'new'
        ).length;

        const unreadSupport = supportConversations.reduce(
          (sum, item) => sum + Number(item?.unreadAdminCount || 0),
          0
        );

        const flaggedCount = Number(flagsData.total || 0);

        if (mounted) {
          setSidebarBadges({
            'admin-approval': pendingApprovals,
            'student-feedback': unreadFeedback,
            'exam-support': unreadSupport,
            'flagged-questions': flaggedCount
          });
        }
      } catch (error) {
        console.error('Failed to fetch sidebar badges:', error);
      }
    };

    fetchSidebarBadges();
    const intervalId = window.setInterval(fetchSidebarBadges, 30000);

    return () => {
      mounted = false;
      window.clearInterval(intervalId);
    };
  }, [userRole]);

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

  const handleExport = async () => {
    try {
      const token = sessionStorage.getItem('adminToken');
      const response = await axios.get('/api/admin/questions/export', {
        headers: { Authorization: `Bearer ${token}` },
        responseType: 'blob'
      });

      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', 'questions_export.csv');
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error('Export failed:', error);
      alert('Failed to export data');
    }
  };

  return (
    <div
      className={`admin-dashboard-page admin-container ${userRole === 'admin' ? 'admin-regular' : 'admin-super'} ${isMobileViewport ? 'admin-mobile' : 'admin-desktop'} sidebar-theme-${sidebarTheme}`}
      style={{ display: 'flex', minHeight: '100vh', width: '100%' }}
    >
      {isMobileViewport && !sidebarCollapsed && (
        <button
          type="button"
          className="admin-sidebar-overlay"
          onClick={toggleSidebar}
          aria-label="Close admin sidebar"
        />
      )}

      <AdminSidebar
        activeSection={activeSection}
        onSectionChange={handleSectionChange}
        collapsed={sidebarCollapsed}
        toggleSidebar={toggleSidebar}
        userRole={userRole}
        isMobileViewport={isMobileViewport}
        sectionBadges={sidebarBadges}
        sidebarTheme={sidebarTheme}
      />

      {sidebarCollapsed && (
        <button
          onClick={toggleSidebar}
          type="button"
          className="admin-sidebar-floating-open-btn"
          style={{
            position: 'fixed',
            left: '10px',
            top: '10px',
            zIndex: 1000,
            background: '#1e40af',
            color: 'white',
            border: 'none',
            borderRadius: '4px',
            padding: '8px 12px',
            cursor: 'pointer'
          }}
        >
          <i className="fas fa-bars"></i>
        </button>
      )}

      <main
        className={`main-content ${isMobileViewport ? 'admin-mobile-main-content' : ''}`}
        style={{
          flex: 1,
          marginLeft: isMobileViewport ? '0' : sidebarCollapsed ? '0' : '280px',
          transition: 'margin-left 0.3s',
          padding: isMobileViewport ? '14px' : '30px'
        }}
      >
        <div className="header">
          <div>
            <h1>
              {SECTION_HEADERS[activeSection] ? (
                SECTION_HEADERS[activeSection]
              ) : (
                <>Welcome to <span>Nursing Exam Keys International Institute</span> Admin</>
              )}
            </h1>
            <p style={{ color: '#64748b', marginTop: '8px' }}>
              {userRole === 'superadmin' ? 'Super Admin' : 'Admin'} Dashboard
            </p>
          </div>

          <div className="user-info">
            <PwaInstallButton
              variant="admin-header"
              className="admin-header-install-btn"
              label="Install App"
              compactLabel="Install"
            />

            {/* Theme Toggle */}
            <button
              type="button"
              className="theme-toggle-btn"
              onClick={toggleGreyMode}
              aria-label={isGreyMode ? 'Switch to light mode' : 'Switch to grey mode'}
              title={isGreyMode ? 'Switch to light mode' : 'Switch to grey mode'}
            >
              <i className={`fas ${isGreyMode ? 'fa-sun' : 'fa-moon'}`}></i>
            </button>

            <div className="time-display">
              <div className="time">
                {now.toLocaleTimeString('en-US', {
                  hour: '2-digit',
                  minute: '2-digit'
                })}
              </div>
              <div className="date">{now.toLocaleDateString('en-GB')}</div>
            </div>

            <div className="user-profile-meta">
              <div className="user-name">{user.name || 'Admin'}</div>
              <div className="user-role-label">
                {userRole === 'superadmin' ? 'Super Admin' : 'Admin'}
              </div>
            </div>

            <div className="user-avatar">{user.name?.charAt(0) || 'A'}</div>
          </div>
        </div>

        {activeSection === 'dashboard' && (
          <div className="section active">
            <AdminStats onSectionChange={handleSectionChange} />
            <QuickActions
              onSectionChange={handleSectionChange}
              userRole={userRole}
              onExport={handleExport}
            />
            <RecentQuestions />
          </div>
        )}

        {activeSection === 'questions' && (
          <div className="section active">
            <ManageQuestions onSectionChange={handleSectionChange} />
          </div>
        )}

        {activeSection === 'upload' && (
          <div className="section active">
            <UploadQuestion />
          </div>
        )}

        {activeSection === 'draft-questions' && (
          <div className="section active">
            <DraftQuestions />
          </div>
        )}

        {activeSection === 'case-studies' && (
          <div className="section active">
            <CaseStudyBuilder editId={caseStudyEditId} />
          </div>
        )}

        {activeSection === 'create-test' && (
          <div className="section active">
            <CreateTest />
          </div>
        )}

        {activeSection === 'landing-page' && userRole === 'superadmin' && (
          <div className="section active">
            <LandingPageStudio />
          </div>
        )}



        {activeSection === 'analytics' && userRole === 'superadmin' && (
          <div className="section active">
            <UsageAnalytics />
          </div>
        )}

        {activeSection === 'category-stats' && (
          <div className="section active">
            <CategoryStats />
          </div>
        )}

        {activeSection === 'all-students' && (
          <div className="section active">
            <AllStudents />
          </div>
        )}

        {activeSection === 'progress-report' && (
          <div className="section active">
            <ProgressReport />
          </div>
        )}

        {activeSection === 'content-management' && (
          <div className="section active">
            <ContentManagement />
          </div>
        )}

        {activeSection === 'exam-support' && userRole === 'superadmin' && (
          <div className="section active">
            <ExamSupportChat />
          </div>
        )}

        {activeSection === 'admin-approval' && userRole === 'superadmin' && (
          <div className="section active">
            <AdminApproval />
          </div>
        )}

        {activeSection === 'face-verification' && userRole === 'superadmin' && (
          <div className="section active">
            <FaceVerificationManagement />
          </div>
        )}

        {activeSection === 'face-verify-logcat' && userRole === 'superadmin' && (
          <div className="section active">
            <FaceVerifyLogcat />
          </div>
        )}

        {activeSection === 'flagged-questions' && (
          <div className="section active">
            <FlaggedQuestions onSectionChange={handleSectionChange} />
          </div>
        )}

        {activeSection === 'reviewed-questions' && (
          <div className="section active">
            <ReviewedQuestions />
          </div>
        )}

        {activeSection === 'logs' && userRole === 'superadmin' && (
          <div className="section active">
            <SystemLogs />
          </div>
        )}

        {activeSection === 'student-feedback' && userRole === 'superadmin' && (
          <div className="section active">
            <StudentFeedback />
          </div>
        )}

        {activeSection === 'settings' && (
          <div className="section active">
            <AdminSettings
              sidebarTheme={sidebarTheme}
              onSidebarThemeChange={handleSidebarThemeChange}
            />
          </div>
        )}

      </main>
    </div>
  );
};

export default AdminDashboard;
