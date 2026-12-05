import { Navigate, useLocation } from 'react-router-dom';
import { useUser } from '../context/UserContext';

const ProtectedRoute = ({ children }) => {
  const { user, loading } = useUser();
  const location = useLocation();
  const token = localStorage.getItem('token');
  if (!token) {
    return <Navigate to="/login" replace />;
  }

  if (loading) {
    return <div>Checking session...</div>;
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (user.role === 'admin' || user.role === 'superadmin') {
    return <Navigate to="/portals/dashboard" replace />;
  }

  // Hard gate: students without a TelegramLink are forced to /link-required
  // BEFORE they can reach any protected student page (dashboard, tests, etc.).
  // Admins/superadmins are always allowed through (their hasTelegramLink is
  // forced to true on the server side).
  //
  // Exception: don't redirect if we're already on /link-required (otherwise
  // we'd get stuck in an infinite redirect loop).
  if (user.role === 'student' && user.hasTelegramLink === false && location.pathname !== '/link-required') {
    return <Navigate to="/link-required" replace />;
  }

  return children;
};

export default ProtectedRoute;
