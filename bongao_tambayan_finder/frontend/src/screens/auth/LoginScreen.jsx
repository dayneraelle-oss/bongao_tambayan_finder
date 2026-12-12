import { useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import useAuth from '../../hooks/useAuth.js';
import authService from '../../services/authService.js';
import InputField from '../../components/common/InputField.jsx';
import Button from '../../components/common/Button.jsx';

function loginError(err) {
  if (err?.response?.status === 401) {
    return 'That email and password did not match. Use the password you set for Bongao Tambayan Finder, or reset it below.';
  }
  if (err?.isAxiosError && !err.response) return 'Could not reach the sign-in server. Please try again.';
  return err?.response?.data?.message || 'Could not sign in. Please try again.';
}

export default function LoginScreen() {
  const { save } = useAuth();
  const nav = useNavigate();
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const [showPw, setShowPw] = useState(false);
  const [params] = useSearchParams();
  const ownerLogin = params.get('role') === 'owner';
  const { state } = useLocation();
  const formRef = useRef(null);

  const finish = (data) => {
    save(data.token, data.user, data.refresh_token);
    nav(data.user.role === 'admin' ? '/admin'
      : data.user.role === 'owner' ? '/owner' : '/', { replace: true });
  };

  const loginWithCredentials = async (emailInput, passwordInput) => {
    setMsg('');
    setBusy(true);
    const creds = {
      email: emailInput.trim(),
      password: passwordInput,
    };
    try {
      const res = await authService.login(creds);
      finish(res.data);
    } catch (err) {
      setMsg(loginError(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <h1>{ownerLogin ? 'Business owner login' : 'Login'}</h1>
      {params.get('registered') === '1' && <p role="status">Account created. You can log in now.</p>}
      {state?.passwordReset && <p role="status">Password updated. Sign in with your new password.</p>}
      <form ref={formRef} onSubmit={(e) => {
        e.preventDefault();
        if (busy) return;
        const fd = new FormData(e.currentTarget);
        loginWithCredentials(
          fd.get('email') ?? '',
          fd.get('password') ?? '',
        );
      }}>
        <InputField label="Email" type="email" name="email" autoComplete="username" defaultValue={state?.email || ''} required />
        <InputField label="Password" type={showPw ? 'text' : 'password'} name="password" autoComplete="current-password" required />
        <label className="field" style={{ flexDirection: 'row', gap: '0.5rem', alignItems: 'center' }}>
          <input type="checkbox" checked={showPw} onChange={(e) => setShowPw(e.target.checked)} />
          <span>Show password</span>
        </label>
        <Button type="submit" disabled={busy}>{busy ? 'Signing in...' : 'Login'}</Button>
        {msg && <p role="alert" className="error-msg">{msg}</p>}
      </form>
      <p><Button type="button" variant="secondary" onClick={() => {
        const email = new FormData(formRef.current).get('email').trim();
        nav('/auth/forgot', { state: { email } });
      }}>Forgot password?</Button></p>
      <p>No account? <Link to={ownerLogin ? '/auth/register?role=owner' : '/auth/register'}>Register</Link></p>
    </>
  );
}
