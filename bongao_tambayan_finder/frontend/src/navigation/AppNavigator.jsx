import { useState } from 'react';
import { Link, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import Header from '../components/layout/Header.jsx';
import Footer from '../components/layout/Footer.jsx';
import BottomNavigation from '../components/layout/BottomNavigation.jsx';
import AuthNavigator from './AuthNavigator.jsx';
import UserNavigator from './UserNavigator.jsx';
import OwnerNavigator from './OwnerNavigator.jsx';
import AdminNavigator from './AdminNavigator.jsx';
import useAuth from '../hooks/useAuth.js';
import authService from '../services/authService.js';

function VerificationBanner() {
  const { user } = useAuth();
  const [msg, setMsg] = useState('');
  const [devToken, setDevToken] = useState('');
  if (!user || user.email_verified || user.role === 'admin') return null;
  return (
    <div className="verify-banner">
      <span>Your email is not verified. <Link to="/auth/verify">Verify it</Link> or </span>
      <button className="btn btn-secondary btn-sm" onClick={async () => {
        setMsg(''); setDevToken('');
        try {
          const res = await authService.resendVerification(user.email);
          setMsg(res.message);
          if (res.data?.dev_token) setDevToken(res.data.dev_token);
        } catch { setMsg('Could not resend. Please try again.'); }
      }}>resend link</button>
      {msg && <span className="verify-banner-msg">{msg}</span>}
      {devToken && <Link className="verify-banner-msg"
        to={`/auth/verify?token=${devToken}`}>Use local verification link</Link>}
    </div>
  );
}

export default function AppNavigator() {
  const { pathname } = useLocation();
  const isAuthPage = pathname.startsWith('/auth');

  if (isAuthPage) {
    return (
      <main className="auth-page">
        <div className="auth-shell">
          <Link className="brand auth-brand" to="/">dY"? Bongao Tambayan Finder</Link>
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
      <VerificationBanner />
      <main>
        <Routes>
          <Route path="/login" element={<Navigate to="/auth/login" replace />} />
          <Route path="/register" element={<Navigate to="/auth/register" replace />} />
          <Route path="/role" element={<Navigate to="/auth/role" replace />} />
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
