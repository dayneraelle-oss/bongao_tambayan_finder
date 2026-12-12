import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import adminService from '../../services/adminService.js';
import LoadingSpinner from '../../components/common/LoadingSpinner.jsx';
import { getError } from '../../utils/helpers.js';

const TABS = [
  { key: 'reports', label: 'Reports' },
  { key: 'reviews', label: 'Reviews' },
  { key: 'posts', label: 'Posts' },
  { key: 'comments', label: 'Comments' },
];

export default function AdminModerationScreen() {
  const [tab, setTab] = useState('reports');
  const [reviews, setReviews] = useState([]);
  const [posts, setPosts] = useState([]);
  const [comments, setComments] = useState([]);
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState('');
  const [reportStatus, setReportStatus] = useState('open');
  const [selected, setSelected] = useState([]);
  const [note, setNote] = useState('');
  const [notice, setNotice] = useState('');
  const [saving, setSaving] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const [r, p, c, f] = await Promise.all([
        adminService.reviews(),
        adminService.posts(),
        adminService.comments(),
        adminService.reports(reportStatus),
      ]);
      setReviews(r.data); setPosts(p.data); setComments(c.data);
      setReports(f.data); setMsg('');
    } catch (e) { setReports([]); setMsg(getError(e, 'Could not load content')); }
    finally { setLoading(false); }
  };
  useEffect(() => { load(); }, [reportStatus]);

  const removeReview = async (id) => {
    if (!confirm('Remove this review?')) return;
    try { await adminService.deleteReview(id); load(); }
    catch (e) { setMsg(getError(e)); }
  };

  const removePost = async (id) => {
    if (!confirm('Remove this post?')) return;
    try { await adminService.deletePost(id); load(); }
    catch (e) { setMsg(getError(e)); }
  };

  const removeComment = async (id) => {
    if (!confirm('Remove this comment?')) return;
    try { await adminService.deleteComment(id); load(); }
    catch (e) { setMsg(getError(e)); }
  };

  const resolve = async (ids, status, bulk = false) => {
    if (!ids.length || saving || loading) return;
    if (bulk && !confirm(`${status === 'resolved' ? 'Resolve' : 'Dismiss'} ${ids.length} selected report(s)?`)) return;
    setSaving(true); setMsg(''); setNotice('');
    try {
      const result = bulk ? await adminService.bulkReports(ids, status, note.trim())
        : await adminService.resolveReport(ids[0], status, note.trim());
      setNotice(result.message); setSelected([]); setNote('');
      await load();
    } catch (e) { setMsg(getError(e)); }
    finally { setSaving(false); }
  };

  const counts = {
    reports: reports.length, reviews: reviews.length,
    posts: posts.length, comments: comments.length,
  };

  return (
    <>
      <h1>Moderation</h1>
      <p className="muted">Review user reports and remove inappropriate content.</p>
      <div className="admin-tabs">
        {TABS.map((t) => (
          <button key={t.key} className={tab === t.key ? 'active' : ''}
            onClick={() => setTab(t.key)}>
            {t.label} ({counts[t.key]})
          </button>
        ))}
      </div>
      {msg && <p className="error-msg">{msg}</p>}
      {tab === 'reports' && <>
        <div className="search-row wrap">
          <label className="inline-field">Report status
            <select value={reportStatus} disabled={saving || loading} onChange={(e) => {
              setLoading(true); setSelected([]); setNote(''); setNotice(''); setReportStatus(e.target.value);
            }}>
              <option value="open">Open</option><option value="resolved">Resolved</option>
              <option value="dismissed">Dismissed</option><option value="all">All</option>
            </select>
          </label>
          {reports.some((report) => report.status === 'open') && !loading && <>
            <label className="inline-field">Decision note (optional)
              <input value={note} maxLength={500} disabled={saving} onChange={(e) => setNote(e.target.value)} />
            </label>
            <span>{selected.length} selected</span>
            <button type="button" className="btn btn-sm" disabled={saving || !selected.length}
              onClick={() => resolve(selected, 'resolved', true)}>Resolve selected</button>
            <button type="button" className="btn secondary btn-sm" disabled={saving || !selected.length}
              onClick={() => resolve(selected, 'dismissed', true)}>Dismiss selected</button>
          </>}
        </div>
        {notice && <p role="status">{notice}</p>}
      </>}
      {loading ? <LoadingSpinner /> : (
        <div className="admin-list">
          {tab === 'reports' && reports.map((r) => (
            <div key={r.id} className="admin-row">
              <div>
                <b>{r.reporter_name || 'User'}</b> flagged{' '}
                <span className="badge">{r.target_type} #{r.target_id}</span>
                {' '}<span className="badge">{r.status}</span>
                <div className="meta">{r.created_at?.slice(0, 16).replace('T', ' ')}</div>
                <p style={{ margin: '4px 0' }}>“{r.reason}”</p>
                <p className="muted" style={{ margin: 0 }}>
                  Content: {r.target_preview || '(unavailable)'}
                </p>
                <details>
                  <summary>Report history</summary>
                  {r.history?.length ? <ul>{r.history.map((entry) => (
                    <li key={entry.id}>
                      <b>{entry.actor_name || 'Unknown actor'}</b> · {entry.action.replaceAll('_', ' ')}
                      {' · '}{entry.created_at?.slice(0, 16).replace('T', ' ')} UTC
                      {entry.note && <p>{entry.note}</p>}
                    </li>
                  ))}</ul> : <p>No recorded actions.</p>}
                </details>
              </div>
              <div className="admin-actions">
                {r.target_type === 'business' && (
                  <Link className="btn secondary btn-sm" to={`/business/${r.target_id}`}>Open</Link>
                )}
                {r.status === 'open' && <>
                <label className="check-field"><input type="checkbox" aria-label={`Select report ${r.id}`}
                  checked={selected.includes(r.id)} disabled={saving || (selected.length >= 100 && !selected.includes(r.id))}
                  onChange={(e) => setSelected(e.target.checked ? [...selected, r.id] : selected.filter((id) => id !== r.id))} /> Select</label>
                <button className="btn btn-sm" disabled={saving} onClick={() => resolve([r.id], 'resolved')}>
                  Resolve
                </button>
                <button className="btn secondary btn-sm" disabled={saving} onClick={() => resolve([r.id], 'dismissed')}>
                  Dismiss
                </button>
                </>}
              </div>
            </div>
          ))}
          {tab === 'reports' && !reports.length && !msg && <p>No {reportStatus === 'all' ? '' : `${reportStatus} `}reports.</p>}

          {tab === 'reviews' && reviews.map((r) => (
            <div key={r.id} className="admin-row">
              <div>
                <b>{r.user_name || 'User'}</b> → {r.business_name || 'Spot'}
                <div className="meta">{'★'.repeat(r.rating)} · {r.created_at?.slice(0, 10)}</div>
                <p style={{ margin: '4px 0' }}>{r.comment}</p>
              </div>
              <div className="admin-actions">
                <button className="btn danger btn-sm" onClick={() => removeReview(r.id)}>Remove</button>
              </div>
            </div>
          ))}
          {tab === 'reviews' && !reviews.length && <p>No reviews.</p>}

          {tab === 'posts' && posts.map((p) => (
            <div key={p.id} className="admin-row">
              <div>
                <b>{p.business_name || 'Spot'}</b> · {p.author_name}
                <div className="meta">{p.created_at?.slice(0, 10)} · ❤️ {p.like_count} · 💬 {p.comment_count}</div>
                <p style={{ margin: '4px 0' }}>{p.caption}</p>
              </div>
              <div className="admin-actions">
                <button className="btn danger btn-sm" onClick={() => removePost(p.id)}>Remove</button>
              </div>
            </div>
          ))}
          {tab === 'posts' && !posts.length && <p>No posts.</p>}

          {tab === 'comments' && comments.map((c) => (
            <div key={c.id} className="admin-row">
              <div>
                <b>{c.user_name || 'User'}</b>
                <span className="meta"> on {c.post_caption || c.business_name || `post #${c.post_id}`}</span>
                <div className="meta">{c.created_at?.slice(0, 16).replace('T', ' ')}</div>
                <p style={{ margin: '4px 0' }}>{c.text}</p>
              </div>
              <div className="admin-actions">
                <button className="btn danger btn-sm" onClick={() => removeComment(c.id)}>Remove</button>
              </div>
            </div>
          ))}
          {tab === 'comments' && !comments.length && <p>No comments.</p>}
        </div>
      )}
    </>
  );
}
