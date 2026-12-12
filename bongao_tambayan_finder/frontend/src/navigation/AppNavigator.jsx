import { Link, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import Header from '../components/layout/Header.jsx';
import Footer from '../components/layout/Footer.jsx';
import BottomNavigation from '../components/layout/BottomNavigation.jsx';
import AuthNavigator from './AuthNavigator.jsx';
import UserNavigator from './UserNavigator.jsx';
import OwnerNavigator from './OwnerNavigator.jsx';
import AdminNavigator from './AdminNavigator.jsx';

export default function AppNavigator() {
  const { pathname } = useLocation();
  const isAuthPage = pathname.startsWith('/auth');

  if (isAuthPage) {
    return (
      <main className="auth-page">
        <div className="auth-shell">
          <Link className="brand auth-brand" to="/">Bongao Tambayan Finder</Link>
          <div className="auth-card">
            <Routes>
              <Route path="/auth/*" element={<AuthNavigator />} />
              <Route path="*" element={<Navigate to="/auth/login" replace />} />
            </Routes>
          </div>
        </div>
      </main>
    );
  }

  return (
    <>
      <Header />
      <main>
        <Routes>
          <Route path="/login" element={<Navigate to="/auth/login" replace />} />
          <Route path="/register" element={<Navigate to="/auth/register" replace />} />
          <Route path="/role" element={<Navigate to="/auth/role" replace />} />
          <Route path="/dashboard" element={<Navigate to="/owner" replace />} />
          <Route path="/owner/*" element={<OwnerNavigator />} />
          <Route path="/admin/*" element={<AdminNavigator />} />
          <Route path="/*" element={<UserNavigator />} />
        </Routes>
      </main>
      <BottomNavigation />
      <Footer />
    </>
  );
}
