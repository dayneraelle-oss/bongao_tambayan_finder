import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import adminService from '../../services/adminService.js';
import LoadingSpinner from '../../components/common/LoadingSpinner.jsx';
import { getError } from '../../utils/helpers.js';

export default function AdminDashboardScreen() {
  const [stats, setStats] = useState(null);
  const [pending, setPending] = useState([]);
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);

  const load = async () => {
    try {
      const [s, p] = await Promise.all([
        adminService.stats(),
        adminService.businesses('pending'),
      ]);
      setStats(s.data); setPending(p.data);
    } catch (e) { setMsg(getError(e, 'Could not load admin data')); }
  };
  useEffect(() => { load(); }, []);

  const setFlags = async (id, flags) => {
    setBusy(true);
    try {
      await adminService.updateBusiness(id, flags);
      await load();
    } catch (e) { setMsg(getError(e)); }
    finally { setBusy(false); }
  };

  const downloadBackup = async () => {
    try {
      const blob = await adminService.downloadBackup();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `tambayan-backup-${new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-')}.sql`;
      document.body.appendChild(a); a.click(); a.remove();
      URL.revokeObjectURL(url);
      setMsg('Backup downloaded.');
    } catch (e) {
      const data = e?.response?.data;
      if (data instanceof Blob) {
        const text = await data.text();
        try {
          setMsg(JSON.parse(text).message || 'Backup failed');
          return;
        } catch (parseError) {
          setMsg(text || 'Backup failed');
          return;
        }
      }
      setMsg(getError(e, 'Backup failed'));
    }
  };

  if (!stats) return msg ? <p className="error-msg">{msg}</p> : <LoadingSpinner />;

  return (
    <>
      <h1>Admin overview</h1>
      <p className="muted">Moderate listings, verify businesses, and keep content reliable.</p>

      <div className="stat-row">
        <div className="stat"><b>{stats.total_businesses}</b><span>Spots</span></div>
        <div className="stat"><b>{stats.pending_businesses}</b><span>Pending</span></div>
        <div className="stat"><b>{stats.verified_businesses}</b><span>Verified</span></div>
        <div className="stat"><b>{stats.total_users}</b><span>Users</span></div>
        <div className="stat"><b>{stats.total_reviews}</b><span>Reviews</span></div>
        <div className="stat"><b>{stats.avg_rating}</b><span>Avg rating</span></div>
        <div className="stat"><b>{stats.total_views}</b><span>Total views</span></div>
        <div className="stat"><b>{stats.total_favorites}</b><span>Favorites</span></div>
      </div>

      <p>
        <Link className="btn" to="/admin/businesses">Manage all businesses</Link>{' '}
        <Link className="btn secondary" to="/admin/moderation">Moderate content</Link>{' '}
        <Link className="btn secondary" to="/admin/users">Manage users</Link>{' '}
        <button className="btn secondary" onClick={downloadBackup}>⬇ Download backup</button>
      </p>
      {msg && <p>{msg}</p>}

      <h2>Pending approvals ({pending.length})</h2>
      {!pending.length && <p>Nothing waiting for approval. 🎉</p>}
      <div className="admin-list">
        {pending.map((b) => (
          <div key={b.id} className="admin-row">
            <div>
              <b>{b.name}</b>
              <div className="meta">{b.category} · {b.barangay} · owner: {b.owner_name || '—'}</div>
            </div>
            <div className="admin-actions">
              <button className="btn btn-sm" disabled={busy}
                onClick={() => setFlags(b.id, { is_approved: true })}>Approve</button>
              <button className="btn secondary btn-sm" disabled={busy}
                onClick={() => setFlags(b.id, { is_verified: true })}>Verify</button>
              <button className="btn danger btn-sm" disabled={busy}
                onClick={() => setFlags(b.id, { is_approved: false })}>Reject</button>
            </div>
          </div>
        ))}
      </div>
    </>
  );
}
