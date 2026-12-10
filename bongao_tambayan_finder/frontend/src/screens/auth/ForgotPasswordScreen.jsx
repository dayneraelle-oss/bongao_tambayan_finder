import { useState } from 'react';
import { Link } from 'react-router-dom';
import authService from '../../services/authService.js';
import InputField from '../../components/common/InputField.jsx';
import Button from '../../components/common/Button.jsx';
import { getError } from '../../utils/helpers.js';

export default function ForgotPasswordScreen() {
  const [email, setEmail] = useState('');
  const [msg, setMsg] = useState('');
  const [devToken, setDevToken] = useState('');
  const [busy, setBusy] = useState(false);

  return (
    <>
      <h1>Forgot password</h1>
      <p className="muted">We will send a reset link if that email is registered.</p>
      <form onSubmit={async (e) => {
        e.preventDefault();
        setMsg('');
        setDevToken('');
        setBusy(true);
        try {
          const res = await authService.forgotPassword(email);
          setMsg(res.message || 'If that email is registered, a reset link is on its way.');
          if (res.data?.dev_token) setDevToken(res.data.dev_token);
        } catch (err) {
          setMsg(getError(err, 'Could not request a reset'));
        } finally {
          setBusy(false);
        }
      }}>
        <InputField label="Email" type="email" value={email}
          onChange={(e) => setEmail(e.target.value)} required />
        <Button type="submit" disabled={busy}>{busy ? 'Sending...' : 'Send reset link'}</Button>
      </form>
      {msg && <p>{msg}</p>}
      {devToken && <p><Link to={`/auth/reset?token=${devToken}`}>Use local reset link</Link></p>}
      <p><Link to="/auth/login">Back to login</Link></p>
    </>
  );
}
