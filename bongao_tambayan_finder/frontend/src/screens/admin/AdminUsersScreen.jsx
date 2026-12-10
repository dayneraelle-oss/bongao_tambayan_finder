import { useEffect, useState } from 'react';
import adminService from '../../services/adminService.js';
import useAuth from '../../hooks/useAuth.js';
import LoadingSpinner from '../../components/common/LoadingSpinner.jsx';
import { getError } from '../../utils/helpers.js';

const ROLES = ['user', 'owner', 'admin'];

export default function AdminUsersScreen() {
  const { user } = useAuth();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState('');

  const load = async () => {
    setLoading(true);
    try { setItems((await adminService.users()).data); setMsg(''); }
    catch (e) { setMsg(getError(e, 'Could not load users')); }
    finally { setLoading(false); }
  };
  useEffect(() => { load(); }, []);

  const changeRole = async (id, role) => {
    try { await adminService.updateUser(id, role); load(); }
    catch (e) { setMsg(getError(e)); }
  };

  return (
    <>
      <h1>Users</h1>
      <p className="muted">Promote trusted owners to admin or adjust account roles.</p>
      {msg && <p className="error-msg">{msg}</p>}
      {loading ? <LoadingSpinner /> : (
        <table className="orders">
          <thead>
            <tr><th>Name</th><th>Email</th><th>Role</th><th>Joined</th></tr>
          </thead>
          <tbody>
            {items.map((u) => (
              <tr key={u.id}>
                <td>{u.name}{u.id === user?.id ? ' (you)' : ''}</td>
                <td>{u.email}</td>
                <td>
                  <select
                    value={u.role}
                    disabled={u.id === user?.id}
                    onChange={(e) => changeRole(u.id, e.target.value)}
                  >
                    {ROLES.map((r) => <option key={r} value={r}>{r}</option>)}
                  </select>
                </td>
                <td>{u.created_at ? u.created_at.slice(0, 10) : '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </>
  );
}
