import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import useAuth from '../../hooks/useAuth.js';
import authService from '../../services/authService.js';
import firebaseAuth, { firebaseErrorMessage } from '../../services/firebaseAuth.js';
import InputField from '../../components/common/InputField.jsx';
import Button from '../../components/common/Button.jsx';
import { getError } from '../../utils/helpers.js';

export default function LoginScreen() {
  const { save } = useAuth();
  const nav = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);

  const finish = (data) => {
    save(data.token, data.user, data.refresh_token);
    nav(data.user.role === 'admin' ? '/admin'
      : data.user.role === 'owner' ? '/owner' : '/');
  };

  const run = async (startSignIn) => {
    setMsg('');
    setBusy(true);
    try {
      const idToken = await startSignIn();
      const res = await authService.firebaseExchange({ id_token: idToken });
      finish(res.data);
    } catch (err) {
      setMsg(err?.code ? firebaseErrorMessage(err) : getError(err, 'Login failed'));
    } finally {
      setBusy(false);
    }
  };

  const loginWithCredentials = async () => {
    setMsg('');
    setBusy(true);
    try {
      let data;
      try {
        // Local accounts log in directly.
        const res = await authService.login({ email, password });
        data = res.data;
      } catch (localErr) {
        const status = localErr?.response?.status;
        if (status && status !== 400 && status !== 401) throw localErr;
        // Fall back to Firebase for Firebase-managed accounts.
        try {
          const idToken = await firebaseAuth.emailLogin({ email, password });
          const res = await authService.firebaseExchange({ id_token: idToken });
          data = res.data;
        } catch (fbErr) {
          // Prefer the backend's message for normal credential failures.
          throw localErr?.response?.data?.message ? localErr : (fbErr?.code ? fbErr : localErr);
        }
      }
      finish(data);
    } catch (err) {
      setMsg(err?.code ? firebaseErrorMessage(err) : getError(err, 'Login failed'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <h1>Login</h1>
      <form onSubmit={(e) => {
        e.preventDefault();
        loginWithCredentials();
      }}>
        <InputField label="Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        <InputField label="Password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
        <Button type="submit" disabled={busy}>{busy ? 'Signing in...' : 'Login'}</Button>
      </form>
      <Button type="button" variant="secondary" disabled={busy}
        onClick={() => run(() => firebaseAuth.googleLogin())}>
        Continue with Google
      </Button>
      {msg && <p>{msg}</p>}
      <p><Link to="/auth/forgot">Forgot password?</Link></p>
      <p>No account? <Link to="/auth/register">Register</Link></p>
    </>
  );
}
