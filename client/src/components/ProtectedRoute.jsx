import { Navigate } from 'react-router-dom';
import { useUser } from '../context/UserContext';

const ProtectedRoute = ({ children }) => {
  const { user, loading } = useUser();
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

  // Telegram linking is now OPTIONAL (owner's order after students complained
  // they were being locked out and removed): the old hard gate that forced
  // every student without a TelegramLink to /link-required is GONE. The green
  // "Join Telegram Group" button on the dashboard is the standing invite —
  // new website signups tap it to connect and get their group invite, while
  // existing students simply ignore it and use the site as normal.
  // Admins/superadmins are redirected to the admin panel as before.
  return children;
};

export default ProtectedRoute;
