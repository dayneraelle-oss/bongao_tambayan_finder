import { Routes, Route, Navigate, Link } from 'react-router-dom';
import useAuth from '../hooks/useAuth.js';
import AdminDashboardScreen from '../screens/admin/AdminDashboardScreen.jsx';
import AdminBusinessesScreen from '../screens/admin/AdminBusinessesScreen.jsx';
import AdminModerationScreen from '../screens/admin/AdminModerationScreen.jsx';
import AdminUsersScreen from '../screens/admin/AdminUsersScreen.jsx';

function Guard({ children }) {
  const { user } = useAuth();
  if (!user) return <Navigate to="/auth/login" replace />;
  if (user.role !== 'admin') {
    return <p>Admin access required. <Link to="/">Back to home</Link></p>;
  }
  return children;
}

export default function AdminNavigator() {
  return (
    <Guard>
      <div className="admin-tabs">
        <Link to="/admin">Overview</Link>
        <Link to="/admin/businesses">Businesses</Link>
        <Link to="/admin/moderation">Moderation</Link>
        <Link to="/admin/users">Users</Link>
      </div>
      <Routes>
        <Route path="/" element={<AdminDashboardScreen />} />
        <Route path="/businesses" element={<AdminBusinessesScreen />} />
        <Route path="/moderation" element={<AdminModerationScreen />} />
        <Route path="/users" element={<AdminUsersScreen />} />
      </Routes>
    </Guard>
  );
}
