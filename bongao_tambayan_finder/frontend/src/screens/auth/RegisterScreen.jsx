import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import useAuth from '../../hooks/useAuth.js';
import authService from '../../services/authService.js';
import InputField from '../../components/common/InputField.jsx';
import Button from '../../components/common/Button.jsx';

export default function RegisterScreen() {
  const { save } = useAuth();
  const nav = useNavigate();
  const [params] = useSearchParams();
  const [role, setRole] = useState(params.get('role') === 'owner' ? 'owner' : 'user');
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);

  const registerLocal = async (event) => {
    event.preventDefault();
    if (busy) return;
    const fields = new FormData(event.currentTarget);
    const email = String(fields.get('email')).trim();
    const password = fields.get('password');
    setMsg('');
    setBusy(true);
    try {
      const res = await authService.register({
        name: String(fields.get('name')).trim(), email, password, role,
      });
      const registeredEmail = res.data?.user?.email || email;
      try {
        const { data } = await authService.login({ email: registeredEmail, password });
        save(data.token, data.user, data.refresh_token);
        nav(data.user.role === 'owner' ? '/owner' : '/', { replace: true });
      } catch {
        nav('/auth/login?registered=1', { replace: true, state: { email: registeredEmail } });
      }
    } catch (err) {
      setMsg(err?.response?.data?.message || 'Could not create your account. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <h1>Register</h1>
      <form onSubmit={registerLocal}>
        <InputField label="Name" name="name" autoComplete="name" required minLength={2} maxLength={120} />
        <InputField label="Email" name="email" type="email" autoComplete="username" required maxLength={120} />
        <InputField label="Password (min 6)" name="password" type="password" autoComplete="new-password" required minLength={6} maxLength={128} />
        <label className="field"><span>Role</span>
          <select value={role} onChange={(e) => setRole(e.target.value)}>
            <option value="user">Customer</option>
            <option value="owner">Business owner</option>
          </select>
        </label>
        <Button type="submit" disabled={busy}>{busy ? 'Creating...' : 'Create account'}</Button>
      </form>
      {msg && <p role="alert">{msg}</p>}
      <p>Already have an account? <Link to="/auth/login">Log in</Link></p>
      <p><Link to="/auth/role">Not sure? Choose a role first</Link></p>
    </>
  );
}
