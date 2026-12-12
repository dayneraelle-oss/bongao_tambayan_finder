import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import adminService from '../../services/adminService.js';
import LoadingSpinner from '../../components/common/LoadingSpinner.jsx';
import { getError } from '../../utils/helpers.js';
import { categoryLabel } from '../../constants/catalog.js';

const FILTERS = [
  { value: 'all', label: 'All listings' },
  { value: 'pending', label: 'Pending approval' },
  { value: 'approved', label: 'Approved' },
  { value: 'verified', label: 'Verified' },
];

export default function AdminBusinessesScreen() {
  const [status, setStatus] = useState('all');
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState('');

  const load = async (nextStatus = status) => {
    setLoading(true);
    try {
      const r = await adminService.businesses(nextStatus);
      setItems(r.data); setMsg('');
    } catch (e) { setMsg(getError(e, 'Could not load businesses')); }
    finally { setLoading(false); }
  };
  useEffect(() => { load(status); }, [status]);

  const setFlags = async (id, flags) => {
    try { await adminService.updateBusiness(id, flags); load(status); }
    catch (e) { setMsg(getError(e)); }
  };

  return (
    <>
      <h1>Businesses</h1>
      <label className="inline-field">
        <span>Show</span>
        <select value={status} onChange={(e) => setStatus(e.target.value)}>
          {FILTERS.map((f) => <option key={f.value} value={f.value}>{f.label}</option>)}
        </select>
      </label>
      {msg && <p className="error-msg">{msg}</p>}
      {loading ? <LoadingSpinner /> : (
        <div className="admin-list">
          {items.map((b) => (
            <div key={b.id} className="admin-row">
              <div>
                <b>{b.name}</b>{' '}
                {b.is_verified && <span className="badge verified">✓ Verified</span>}{' '}
                {!b.is_approved && <span className="badge warning">Pending</span>}
                <div className="meta">
                  {categoryLabel(b.category)} · {b.barangay} · owner: {b.owner_name || '—'} ·
                  {' '}★ {b.avg_rating} · 👁 {b.view_count}
                </div>
              </div>
              <div className="admin-actions">
                <Link className="btn secondary btn-sm" to={`/business/${b.id}`}>
                  {b.is_approved ? 'View listing' : 'Preview listing'}
                </Link>
                {b.is_approved ? (
                  <button className="btn secondary btn-sm"
                    onClick={() => setFlags(b.id, { is_approved: false })}>Unapprove</button>
                ) : (
                  <button className="btn btn-sm"
                    onClick={() => setFlags(b.id, { is_approved: true })}>Approve</button>
                )}
                {b.is_verified ? (
                  <button className="btn secondary btn-sm"
                    onClick={() => setFlags(b.id, { is_verified: false })}>Unverify</button>
                ) : (
                  <button className="btn btn-sm"
                    onClick={() => setFlags(b.id, { is_verified: true })}>Verify</button>
                )}
              </div>
            </div>
          ))}
          {!items.length && <p>No listings in this filter.</p>}
        </div>
      )}
    </>
  );
}
