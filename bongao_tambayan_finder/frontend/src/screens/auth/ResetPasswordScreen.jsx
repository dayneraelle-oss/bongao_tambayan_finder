import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import authService from '../../services/authService.js';
import InputField from '../../components/common/InputField.jsx';
import Button from '../../components/common/Button.jsx';
import { getError } from '../../utils/helpers.js';

export default function ResetPasswordScreen() {
  const [params] = useSearchParams();
  const token = params.get('token') || '';
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [msg, setMsg] = useState('');
  const [done, setDone] = useState(false);

  return (
    <>
      <h1>Reset password</h1>
      {!token ? <p className="error-msg">Missing or invalid reset link.</p> : (
        <form onSubmit={async (e) => {
          e.preventDefault();
          setMsg('');
          if (password !== confirm) { setMsg('Passwords do not match.'); return; }
          try {
            const res = await authService.resetPassword(token, password);
            setMsg(res.message);
            setDone(res.status === 'success');
          } catch (err) { setMsg(getError(err, 'Could not reset password')); }
        }}>
          <InputField label="New password (min 6)" type="password" value={password}
            onChange={(e) => setPassword(e.target.value)} required minLength={6} />
          <InputField label="Confirm password" type="password" value={confirm}
            onChange={(e) => setConfirm(e.target.value)} required minLength={6} />
          <Button type="submit">Set new password</Button>
        </form>
      )}
      {msg && <p className={done ? '' : 'error-msg'}>{msg}</p>}
      <p><Link to="/auth/login">Back to login</Link></p>
    </>
  );
}
