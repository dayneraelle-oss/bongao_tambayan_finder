import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import authService from '../../services/authService.js';
import InputField from '../../components/common/InputField.jsx';
import Button from '../../components/common/Button.jsx';
import { getError } from '../../utils/helpers.js';

export default function ForgotPasswordScreen() {
  const { state } = useLocation();
  const [msg, setMsg] = useState('');
  const [devToken, setDevToken] = useState('');
  const [busy, setBusy] = useState(false);
  const [emailForLogin, setEmailForLogin] = useState(state?.email || '');
  const [error, setError] = useState('');

  return (
    <>
      <h1>Forgot password</h1>
      <p className="muted">We will send a reset link if that email is registered.</p>
      <form onSubmit={async (e) => {
        e.preventDefault();
        if (busy) return;
        const email = String(new FormData(e.currentTarget).get('email') || '').trim();
        setEmailForLogin(email);
        setMsg('');
        setError('');
        setDevToken('');
        setBusy(true);
        try {
          const res = await authService.forgotPassword(email);
          setMsg(res.message || 'If that email is registered, a reset link is on its way.');
          if (res.data?.dev_token) setDevToken(res.data.dev_token);
        } catch (err) {
          setError(getError(err, 'Could not request a reset'));
        } finally {
          setBusy(false);
        }
      }}>
        <InputField label="Email" name="email" type="email" autoComplete="username" defaultValue={state?.email || ''} required />
        <Button type="submit" disabled={busy}>{busy ? 'Sending...' : 'Send reset link'}</Button>
      </form>
      {msg && <p role="status">{msg} Check your spam folder if it doesn’t arrive.</p>}
      {error && <p role="alert" className="error-msg">{error}</p>}
      {devToken && <p><Link to={`/auth/reset?token=${devToken}`} state={{ email: emailForLogin }}>Use local reset link</Link></p>}
      <p><Link to="/auth/login" state={{ email: emailForLogin }}>Back to login</Link></p>
    </>
  );
}
