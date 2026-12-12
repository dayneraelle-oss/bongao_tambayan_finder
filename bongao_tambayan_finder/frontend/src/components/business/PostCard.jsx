import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import postService from '../../services/postService.js';
import useAuth from '../../hooks/useAuth.js';
import { imageUrl, getError } from '../../utils/helpers.js';
import ReportButton from '../common/ReportButton.jsx';

export default function PostCard({ post, onDelete, readOnly = false }) {
  const { user } = useAuth();
  const nav = useNavigate();
  const [likes, setLikes] = useState(post.like_count || 0);
  const [liked, setLiked] = useState(Boolean(post.liked_by_me));
  const [showComments, setShowComments] = useState(false);
  const [comments, setComments] = useState([]);
  const [draft, setDraft] = useState('');
  const [count, setCount] = useState(post.comment_count || 0);

  const needLogin = () => { nav('/auth/login'); return false; };

  const toggleLike = async () => {
    if (!user) return needLogin();
    try {
      const r = await postService.toggleLike(post.id);
      setLiked(r.data.liked); setLikes(r.data.like_count);
    } catch (e) { alert(getError(e)); }
  };

  const openComments = async () => {
    if (!showComments) {
      try { setComments((await postService.comments(post.id)).data); }
      catch (e) { alert(getError(e)); return; }
    }
    setShowComments(!showComments);
  };

  const sendComment = async (e) => {
    e.preventDefault();
    if (!user) return needLogin();
    if (!draft.trim()) return;
    try {
      const r = await postService.addComment(post.id, draft.trim());
      setComments([...comments, r.data]); setDraft('');
      setCount((c) => c + 1);
    } catch (err) { alert(getError(err)); }
  };

  return (
    <div className="card">
      <p style={{ fontSize: 13 }}>
        <b><Link to={`/business/${post.business_id}`}>{post.business_name}</Link></b>
        {' · '}{post.author_name}
      </p>
      {post.image && <img className="post-photo" src={imageUrl(post.image)} alt={`Photo from ${post.business_name || 'the seller'}`} />}
      {post.caption && <p>{post.caption}</p>}
      {!readOnly && <p>
        <button className="btn btn-secondary btn-sm" onClick={toggleLike}>
          {liked ? '❤️' : '🤍'} {likes}
        </button>{' '}
        <button className="btn btn-secondary btn-sm" onClick={openComments}>
          💬 {count}
        </button>{' '}
        <ReportButton targetType="post" targetId={post.id} />{' '}
        {user && user.id === post.user_id && onDelete && (
          <button className="btn btn-secondary btn-sm" onClick={() => onDelete(post)}>Delete</button>
        )}
      </p>}
      {showComments && (
        <div>
          {comments.map((c) => (
            <p key={c.id} style={{ fontSize: 13 }}>
              <b>{c.user_name}</b>: {c.text}
            </p>
          ))}
          <form onSubmit={sendComment} style={{ display: 'flex', gap: 6 }}>
            <input
              placeholder={user ? 'Write a comment...' : 'Login to comment'}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              style={{ flex: 1 }}
            />
            <button className="btn btn-sm" type="submit">Send</button>
          </form>
        </div>
      )}
    </div>
  );
}
