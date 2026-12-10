import { useEffect, useState } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import businessService from '../../services/businessService.js';
import reviewService from '../../services/reviewService.js';
import Button from '../../components/common/Button.jsx';
import LoadingSpinner from '../../components/common/LoadingSpinner.jsx';
import useAuth from '../../hooks/useAuth.js';
import { getError } from '../../utils/helpers.js';

export default function ReviewScreen() {
  const { id } = useParams();
  const { user } = useAuth();
  const nav = useNavigate();
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [existing, setExisting] = useState(false);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState('');

  useEffect(() => {
    if (!user) { setLoading(false); return; }
    businessService.get(id)
      .then((r) => {
        const mine = r.data.my_review;
        if (mine) {
          setExisting(true);
          setRating(mine.rating);
          setComment(mine.comment || '');
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [id, user]);

  if (!user) return <Navigate to="/auth/login" replace />;
  if (loading) return <LoadingSpinner />;

  return (
    <>
      <h1>{existing ? 'Update your review' : 'Rate this spot'}</h1>
      <form onSubmit={async (e) => {
        e.preventDefault();
        try {
          const r = await reviewService.upsert(id, { rating: Number(rating), comment });
          alert(r.message); nav(`/business/${id}`);
        } catch (err) { setMsg(getError(err)); }
      }}>
        <label className="field"><span>Rating</span>
          <select value={rating} onChange={(e) => setRating(e.target.value)}>
            {[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n} ★</option>)}
          </select>
        </label>
        <label className="field"><span>Comment</span>
          <input value={comment} onChange={(e) => setComment(e.target.value)} />
        </label>
        <Button>{existing ? 'Update review' : 'Submit review'}</Button>
      </form>
      {msg && <p>{msg}</p>}
    </>
  );
}
