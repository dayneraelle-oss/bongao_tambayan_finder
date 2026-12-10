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

  const load = async () => {
    setLoading(true);
    try {
      const [r, p, c, f] = await Promise.all([
        adminService.reviews(),
        adminService.posts(),
        adminService.comments(),
        adminService.reports('open'),
      ]);
      setReviews(r.data); setPosts(p.data); setComments(c.data);
      setReports(f.data); setMsg('');
    } catch (e) { setMsg(getError(e, 'Could not load content')); }
    finally { setLoading(false); }
  };
  useEffect(() => { load(); }, []);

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

  const resolve = async (id, status) => {
    try { await adminService.resolveReport(id, status); load(); }
    catch (e) { setMsg(getError(e)); }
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
      {loading ? <LoadingSpinner /> : (
        <div className="admin-list">
          {tab === 'reports' && reports.map((r) => (
            <div key={r.id} className="admin-row">
              <div>
                <b>{r.reporter_name || 'User'}</b> flagged{' '}
                <span className="badge">{r.target_type} #{r.target_id}</span>
                <div className="meta">{r.created_at?.slice(0, 16).replace('T', ' ')}</div>
                <p style={{ margin: '4px 0' }}>“{r.reason}”</p>
                <p className="muted" style={{ margin: 0 }}>
                  Content: {r.target_preview || '(unavailable)'}
                </p>
              </div>
              <div className="admin-actions">
                {r.target_type === 'business' && (
                  <Link className="btn secondary btn-sm" to={`/business/${r.target_id}`}>Open</Link>
                )}
                <button className="btn btn-sm" onClick={() => resolve(r.id, 'resolved')}>
                  Resolve
                </button>
                <button className="btn secondary btn-sm" onClick={() => resolve(r.id, 'dismissed')}>
                  Dismiss
                </button>
              </div>
            </div>
          ))}
          {tab === 'reports' && !reports.length && <p>No open reports. 🎉</p>}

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
