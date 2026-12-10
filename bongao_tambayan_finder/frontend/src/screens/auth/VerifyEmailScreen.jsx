import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import useAuth from '../../hooks/useAuth.js';
import authService from '../../services/authService.js';

export default function VerifyEmailScreen() {
  const [params] = useSearchParams();
  const token = params.get('token') || '';
  const { setUser } = useAuth();
  const [busy, setBusy] = useState(Boolean(token));
  const [msg, setMsg] = useState(token ? 'Verifying your email...' : 'Missing verification token.');

  useEffect(() => {
    if (!token) return undefined;
    let active = true;
    authService.verifyEmail(token)
      .then((res) => {
        if (!active) return;
        if (res.status === 'success') {
          setUser((prev) => prev ? { ...prev, email_verified: true } : prev);
        }
        setMsg(res.message || (res.status === 'success' ? 'Email verified.' : 'Verification failed.'));
      })
      .catch((err) => {
        if (active) setMsg(err.response?.data?.message || 'Verification failed.');
      })
      .finally(() => { if (active) setBusy(false); });
    return () => { active = false; };
  }, [token, setUser]);

  return (
    <>
      <h1>Email verification</h1>
      <p>{msg}</p>
      {busy && <p className="muted">Please wait...</p>}
      <p><Link to="/">Back to home</Link> · <Link to="/auth/login">Login</Link></p>
    </>
  );
}
