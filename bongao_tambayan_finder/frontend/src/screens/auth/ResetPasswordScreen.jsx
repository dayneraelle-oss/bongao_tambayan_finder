import { useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import authService from '../../services/authService.js';
import InputField from '../../components/common/InputField.jsx';
import Button from '../../components/common/Button.jsx';
import { getError } from '../../utils/helpers.js';

export default function ResetPasswordScreen() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { state } = useLocation();
  const token = params.get('token') || '';
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);

  return (
    <>
      <h1>Reset password</h1>
      {!token ? <p className="error-msg">Missing or invalid reset link.</p> : (
        <form onSubmit={async (e) => {
          e.preventDefault();
          if (busy) return;
          const fields = new FormData(e.currentTarget);
          const password = fields.get('password');
          setMsg('');
          if (password !== fields.get('confirm')) { setMsg('Passwords do not match.'); return; }
          setBusy(true);
          try {
            await authService.resetPassword(token, password);
            navigate('/auth/login', { replace: true, state: { passwordReset: true, email: state?.email } });
          } catch (err) {
            setMsg(getError(err, 'Could not reset password'));
          } finally {
            setBusy(false);
          }
        }}>
          <InputField label="New password (min 6)" name="password" type="password" autoComplete="new-password"
            required minLength={6} maxLength={128} />
          <InputField label="Confirm password" name="confirm" type="password" autoComplete="new-password"
            required minLength={6} maxLength={128} />
          <Button type="submit" disabled={busy}>{busy ? 'Updating…' : 'Set new password'}</Button>
        </form>
      )}
      {msg && <p role="alert" className="error-msg">{msg}</p>}
      <p><Link to="/auth/forgot">Request a new reset link</Link></p>
      <p><Link to="/auth/login">Back to login</Link></p>
    </>
  );
}
