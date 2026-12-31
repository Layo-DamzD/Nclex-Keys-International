import { createBrowserRouter, RouterProvider, Outlet, Navigate, useLocation } from 'react-router-dom';
import { UserProvider } from './context/UserContext';
import useKeepAlive from './hooks/useKeepAlive';
import Home from './pages/Home';
import About from './pages/About';
import Contact from './pages/Contact';
import StudentLogin from './pages/StudentLogin';
import StudentSignup from './pages/StudentSignup';
import SignupVerify from './pages/SignupVerify';
import ForgotPassword from './pages/ForgotPassword';
import ResetPassword from './pages/ResetPassword';
import AdminForgotPassword from './pages/AdminForgotPassword';
import AdminResetPassword from './pages/AdminResetPassword';
import AdminForgotAccessCode from './pages/AdminForgotAccessCode';
import StudentDashboard from './pages/StudentDashboard';
import StudentTestReviewPage from './pages/StudentTestReviewPage';
import Brainiac from './pages/Brainiac';
import TestimonialsPage from './pages/TestimonialsPage';
import WhyChoosePage from './pages/WhyChoosePage';
import PublicKnowledgeTest from './pages/PublicKnowledgeTest';
import BookWithBossB from './pages/BookWithBossB';
import ProtectedRoute from './components/ProtectedRoute';
import BookFreeTicker from './components/BookFreeTicker';
import TestSession from './components/TestSession';
import CatSession from './components/CatSession';
import ErrorBoundary from './components/ErrorBoundary';
import LinkRequired from './pages/LinkRequired';
import AdminDashboard from './pages/AdminDashboard';
import AdminRoute from './components/AdminRoute';
import AdminSecret from './pages/AdminSecret';
import AdminLogin from './pages/AdminLogin';
import AdminSignup from './pages/AdminSignup';
import AdminTestReviewPage from './pages/AdminTestReviewPage';
import StudentRenewal from './pages/StudentRenewal';
import RenewalVerify from './pages/RenewalVerify';
import { AppThemeProvider } from './context/AppThemeContext';
import PwaInstallPrompt from './components/PwaInstallPrompt';
import CookieConsentBanner from './components/CookieConsentBanner';


const MAINTENANCE_MODE = false;

function MaintenancePage() {
  return (
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      background: 'linear-gradient(135deg, #0f172a 0%, #1e293b 50%, #0f172a 100%)',
      fontFamily: "'Inter', 'Segoe UI', system-ui, -apple-system, sans-serif",
      padding: '20px',
    }}>
      <div style={{
        textAlign: 'center',
        maxWidth: '520px',
        width: '100%',
      }}>
        <div style={{
          width: '120px',
          height: '120px',
          margin: '0 auto 32px',
          borderRadius: '50%',
          background: 'rgba(239, 68, 68, 0.1)',
          border: '2px solid rgba(239, 68, 68, 0.3)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}>
          <span style={{
            fontSize: '48px',
            fontWeight: 800,
            background: 'linear-gradient(135deg, #ef4444, #f97316)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
          }}>403</span>
        </div>

        <h1 style={{
          fontSize: '28px',
          fontWeight: 700,
          color: '#f8fafc',
          marginBottom: '12px',
        }}>
          Access Temporarily Unavailable
        </h1>

        <p style={{
          fontSize: '16px',
          color: '#94a3b8',
          lineHeight: 1.7,
          marginBottom: '32px',
        }}>
          Our platform is currently undergoing scheduled maintenance to improve your experience.
          We apologize for any inconvenience caused.
        </p>

        <div style={{
          background: 'rgba(30, 41, 59, 0.8)',
          border: '1px solid rgba(100, 116, 139, 0.3)',
          borderRadius: '16px',
          padding: '24px',
          marginBottom: '32px',
        }}>
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
            justifyContent: 'center',
            marginBottom: '12px',
          }}>
            <i className="fas fa-clock" style={{ color: '#f59e0b', fontSize: '18px' }}></i>
            <span style={{ color: '#f8fafc', fontWeight: 600, fontSize: '15px' }}>
              We expect to be back soon
            </span>
          </div>
          <p style={{
            fontSize: '14px',
            color: '#64748b',
            margin: 0,
          }}>
            If you need immediate assistance, please consult the developer.
          </p>
        </div>

        <div style={{
          display: 'flex',
          gap: '12px',
          justifyContent: 'center',
          flexWrap: 'wrap',
        }}>
          <a
            href="mailto:nursingexamkeys@gmail.com"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px',
              padding: '12px 24px',
              background: 'linear-gradient(135deg, #3b82f6, #2563eb)',
              color: '#fff',
              borderRadius: '12px',
              textDecoration: 'none',
              fontWeight: 600,
              fontSize: '14px',
              transition: 'transform 0.2s, box-shadow 0.2s',
              boxShadow: '0 4px 12px rgba(59, 130, 246, 0.3)',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.transform = 'translateY(-2px)';
              e.currentTarget.style.boxShadow = '0 6px 20px rgba(59, 130, 246, 0.4)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.transform = 'translateY(0)';
              e.currentTarget.style.boxShadow = '0 4px 12px rgba(59, 130, 246, 0.3)';
            }}
          >
            <i className="fas fa-envelope"></i>
            Contact Developer
          </a>
        </div>

        <p style={{
          fontSize: '12px',
          color: '#475569',
          marginTop: '40px',
        }}>
          Nursing Exam Keys International Institute
        </p>
      </div>
    </div>
  );
}

// Root layout with theme providers and global components
// /portal → /portals (the admin area was briefly live at /portal; keep it
// redirecting). NOTE: /NCLEXkeys and /admin/* are intentionally DEAD — no
// redirects, per the Institute (the old gateway URL was leaked).
function LegacyAdminRedirect() {
  const location = useLocation();
  const rest = location.pathname.replace(/^\/portal/i, '');
  return <Navigate to={`/portals${rest}${location.search}`} replace />;
}

function AppLayout() {
  // Ping the backend every 10 minutes to prevent Render free-tier sleep.
  // Fires on mount + every 10 min + when tab becomes visible again.
  useKeepAlive();

  return (
    <AppThemeProvider>
      <PwaInstallPrompt />
      <CookieConsentBanner />
      <BookFreeTicker />
      <Outlet />
    </AppThemeProvider>
  );
}

// Maintenance mode router
const maintenanceRouter = createBrowserRouter([
  {
    path: '*',
    element: (
      <UserProvider>
        <AppThemeProvider>
          <MaintenancePage />
        </AppThemeProvider>
      </UserProvider>
    ),
  },
]);

// Main application router
const router = createBrowserRouter([
  {
    element: (
      <UserProvider>
        <AppLayout />
      </UserProvider>
    ),
    children: [
      // Public Routes
      { path: '/', element: <Home /> },
      { path: '/about', element: <About /> },
      { path: '/contact', element: <Contact /> },
      { path: '/book-boss-b', element: <BookWithBossB /> },
      { path: '/book', element: <Navigate to="/book-boss-b" replace /> },
      { path: '/brainiac', element: <Brainiac /> },
      { path: '/testimonials', element: <TestimonialsPage /> },
      { path: '/why-choose-nclex-keys', element: <WhyChoosePage /> },
      { path: '/test-your-knowledge', element: <PublicKnowledgeTest /> },
      { path: '/login', element: <StudentLogin /> },
      { path: '/renew', element: <StudentRenewal /> },
      { path: '/renew/verify', element: <RenewalVerify /> },
      { path: '/signup', element: <StudentSignup /> },
      { path: '/signup/verify', element: <SignupVerify /> },
      { path: '/forgot-password', element: <ForgotPassword /> },
      { path: '/reset-password/:token', element: <ResetPassword /> },
      { path: '/link-required', element: <LinkRequired /> },

      // Student Protected Routes
      { path: '/dashboard', element: (
        <ProtectedRoute>
          <StudentDashboard />
        </ProtectedRoute>
      )},
      { path: '/test-session', element: (
        <ErrorBoundary>
          <ProtectedRoute>
            <TestSession />
          </ProtectedRoute>
        </ErrorBoundary>
      )},
      { path: '/cat-session', element: (
        <ErrorBoundary>
          <ProtectedRoute>
            <CatSession />
          </ProtectedRoute>
        </ErrorBoundary>
      )},
      { path: '/test-review/:resultId', element: (
        <ProtectedRoute>
          <StudentTestReviewPage />
        </ProtectedRoute>
      )},

      // Admin Routes - Secret Gateway
      { path: '/portals', element: <AdminSecret /> },
      { path: '/portal', element: <LegacyAdminRedirect /> }, // briefly-live URL → /portals
      { path: '/portal/*', element: <LegacyAdminRedirect /> },
      { path: '/portals/login', element: <AdminLogin /> },
      { path: '/portals/signup', element: <AdminSignup /> },
      { path: '/portals/forgot-password', element: <AdminForgotPassword /> },
      { path: '/portals/forgot-access-code', element: <AdminForgotAccessCode /> },
      { path: '/portals/reset-password/:token', element: <AdminResetPassword /> },
      { path: '/portals/dashboard', element: (
        <AdminRoute>
          <AdminDashboard />
        </AdminRoute>
      )},
      { path: '/portals/test-results/:resultId/review', element: (
        <AdminRoute>
          <AdminTestReviewPage />
        </AdminRoute>
      )},
      { path: '/portals/review/:resultId', element: (
        <AdminRoute>
          <AdminTestReviewPage />
        </AdminRoute>
      )},

      // Catch-all 404
      { path: '*', element: <Navigate to="/" replace /> },
    ],
  },
]);

function App() {
  if (MAINTENANCE_MODE) {
    return <RouterProvider router={maintenanceRouter} />;
  }

  return <RouterProvider router={router} />;
}

export default App;
