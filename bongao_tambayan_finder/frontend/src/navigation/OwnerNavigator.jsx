import { Routes, Route, Navigate, Link } from 'react-router-dom';
import useAuth from '../hooks/useAuth.js';
import DashboardScreen from '../screens/owner/DashboardScreen.jsx';
import ManageBusinessScreen from '../screens/owner/ManageBusinessScreen.jsx';
import AddProductScreen from '../screens/owner/AddProductScreen.jsx';
import EditProductScreen from '../screens/owner/EditProductScreen.jsx';
import ManageAmenitiesScreen from '../screens/owner/ManageAmenitiesScreen.jsx';
import ManageHoursScreen from '../screens/owner/ManageHoursScreen.jsx';
import OwnerProfileScreen from '../screens/owner/OwnerProfileScreen.jsx';

function Guard({ children }) {
  const { user, token } = useAuth();
  if (!user && token) return <p role="status">Restoring your session…</p>;
  if (!user) return <Navigate to="/auth/login?role=owner" replace />;
  if (user.role !== 'owner' && user.role !== 'admin')
    return <p>Owner account required. <Link to="/auth/login?role=owner">Sign in as a business owner</Link>.</p>;
  return children;
}

export default function OwnerNavigator() {
  return (
    <Guard>
      <Routes>
        <Route path="/" element={<DashboardScreen />} />
        <Route path="/business/:id" element={<ManageBusinessScreen />} />
        <Route path="/business/:id/products/new" element={<AddProductScreen />} />
        <Route path="/business/:id/products/:pid/edit" element={<EditProductScreen />} />
        <Route path="/business/:id/amenities" element={<ManageAmenitiesScreen />} />
        <Route path="/business/:id/hours" element={<ManageHoursScreen />} />
        <Route path="/profile" element={<OwnerProfileScreen />} />
      </Routes>
    </Guard>
  );
}
