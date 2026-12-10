import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import useAuth from '../../hooks/useAuth.js';
import authService from '../../services/authService.js';
import firebaseAuth, { firebaseErrorMessage } from '../../services/firebaseAuth.js';
import InputField from '../../components/common/InputField.jsx';
import Button from '../../components/common/Button.jsx';
import { getError } from '../../utils/helpers.js';

export default function RegisterScreen() {
  const { save } = useAuth();
  const nav = useNavigate();
  const [params] = useSearchParams();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState(params.get('role') === 'owner' ? 'owner' : 'user');
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);

  const finish = (res) => {
    save(res.data.token, res.data.user, res.data.refresh_token);
    nav(res.data.user.role === 'admin' ? '/admin'
      : res.data.user.role === 'owner' ? '/owner' : '/');
  };

  const run = async (startSignUp) => {
    setMsg('');
    setBusy(true);
    try {
      const idToken = await startSignUp();
      const res = await authService.firebaseExchange({ id_token: idToken, name, role });
      finish(res);
    } catch (err) {
      setMsg(err?.code ? firebaseErrorMessage(err) : getError(err, 'Registration failed'));
    } finally {
      setBusy(false);
    }
  };

  const registerLocal = async () => {
    setMsg('');
    setBusy(true);
    try {
      const res = await authService.register({ name, email, password, role });
      if (res.data?.dev_token) {
        nav(`/auth/verify?token=${encodeURIComponent(res.data.dev_token)}`);
        return;
      }
      setMsg(res.message || 'Account created. Check your email to verify your account, then log in.');
    } catch (err) {
      setMsg(getError(err, 'Registration failed'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <h1>Register</h1>
      <form onSubmit={(e) => {
        e.preventDefault();
        registerLocal();
      }}>
        <InputField label="Name" value={name} onChange={(e) => setName(e.target.value)} required minLength={2} />
        <InputField label="Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        <InputField label="Password (min 6)" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={6} />
        <label className="field"><span>Role</span>
          <select value={role} onChange={(e) => setRole(e.target.value)}>
            <option value="user">Customer</option>
            <option value="owner">Business owner</option>
          </select>
        </label>
        <Button type="submit" disabled={busy}>{busy ? 'Creating...' : 'Create account'}</Button>
      </form>
      <Button type="button" variant="secondary" disabled={busy}
        onClick={() => run(() => firebaseAuth.googleLogin())}>
        Continue with Google
      </Button>
      {msg && <p>{msg}</p>}
      <p><Link to="/auth/role">Not sure? Choose a role first</Link></p>
    </>
  );
}
