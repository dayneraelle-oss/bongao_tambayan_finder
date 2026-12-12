import { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import businessService from '../../services/businessService.js';
import reviewService from '../../services/reviewService.js';
import favoriteService from '../../services/favoriteService.js';
import postService from '../../services/postService.js';
import ProductCard from '../../components/business/ProductCard.jsx';
import BusinessAddress from '../../components/business/BusinessAddress.jsx';
import ReviewCard from '../../components/business/ReviewCard.jsx';
import PostCard from '../../components/business/PostCard.jsx';
import RatingStars from '../../components/common/RatingStars.jsx';
import LoadingSpinner from '../../components/common/LoadingSpinner.jsx';
import MapEmbed from '../../components/common/MapEmbed.jsx';
import useAuth from '../../hooks/useAuth.js';
import { getError, imageUrl } from '../../utils/helpers.js';
import { hoursStatus, WEEKDAYS } from '../../utils/weeklyHours.js';
import { categoryLabel, amenityLabel, amenityIcon } from '../../constants/catalog.js';

export default function BusinessDetailsScreen() {
  const { id } = useParams();
  const { user, token } = useAuth();
  return <ListingDetails key={`${id}:${user?.id ?? (token ? 'session' : 'guest')}`} id={id} user={user} />;
}

function ListingDetails({ id, user }) {
  const { hash } = useLocation();
  const [biz, setBiz] = useState(null);
  const [reviews, setReviews] = useState(null);
  const [posts, setPosts] = useState(null);
  const [error, setError] = useState('');
  const [reviewError, setReviewError] = useState('');
  const [postError, setPostError] = useState('');
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    let active = true;
    setError(''); setReviewError(''); setPostError('');
    businessService.get(id)
      .then(({ data }) => { if (active) setBiz(data); })
      .catch((e) => { if (active) setError(getError(e, 'Could not load this spot')); });
    reviewService.list(id)
      .then(({ data }) => { if (active) setReviews(data); })
      .catch(() => { if (active) setReviewError('Could not load reviews.'); });
    postService.forBusiness(id)
      .then(({ data }) => { if (active) setPosts(data); })
      .catch(() => { if (active) setPostError('Could not load seller posts.'); });
    return () => { active = false; };
  }, [id, revision]);

  useEffect(() => {
    if (biz && posts && /^#post-\d+$/.test(hash)) {
      document.getElementById(hash.slice(1))?.scrollIntoView();
    }
  }, [biz, posts, hash]);

  const toggleFavorite = async () => {
    if (!user) return;
    try {
      const r = await favoriteService.toggle(id);
      setBiz((b) => ({
        ...b,
        is_favorited: r.data.favorited,
        total_favorites: Math.max(
          0, (b.total_favorites || 0) + (r.data.favorited ? 1 : -1)),
      }));
    } catch (e) { alert(getError(e)); }
  };

  const removeReview = async (review) => {
    if (!confirm('Delete your review?')) return;
    try { await reviewService.remove(review.id); setRevision((n) => n + 1); }
    catch (e) { alert(getError(e)); }
  };

  if (error) return <p className="error-msg">{error}</p>;
  if (!biz) return <LoadingSpinner />;
  return (
    <>
      {biz.image && <img src={imageUrl(biz.image)} alt="" className="hero-img" />}
      <div className="detail-heading">
        <div>
          <h1>
            {biz.name}{' '}
            {!biz.is_approved && <span className="badge warning">Pending approval</span>}{' '}
            {biz.is_verified && <span className="badge verified">✓ Verified</span>}
          </h1>
          <RatingStars value={biz.avg_rating} total={biz.total_reviews} />
          <p className="meta">
            {categoryLabel(biz.category)} · {biz.barangay} · {biz.price_range} · 👁 {biz.view_count || 0} views
          </p>
        </div>
      </div>
      {!biz.is_approved && <p className="muted">Preview only. This listing isn’t visible to the public.</p>}
      <p>{biz.description}</p>
      <div className="info-grid">
        <div><span>Address</span><b><BusinessAddress business={biz} /></b></div>
        <div><span>Contact</span><b>{biz.contact || '—'}</b></div>
        <div><span>Hours</span><b>{hoursStatus(biz.is_open_now)}</b>
          {biz.opening_hours && <small>{biz.opening_hours}</small>}
        </div>
      </div>
      {biz.hours?.length > 0 && <details>
        <summary>Weekly hours (Bongao local time)</summary>
        <ul>{WEEKDAYS.map(([day, name]) => {
          const row = biz.hours.find((entry) => entry?.day === day);
          return <li key={day}>{name}: {!row ? 'Not set' : row.closed ? 'Closed' :
            row.open === '00:00' && row.close === '24:00' ? 'Open 24 hours' :
              `${row.open}–${row.close}${row.close < row.open ? ' (next day)' : ''}`}</li>;
        })}</ul>
      </details>}

      {(biz.photos || []).length > 0 && (
        <>
          <h2>Photos</h2>
          {[['spot', 'Spot / place'], ['menu', 'Menu'], ['food', 'Food']].map(([kind, label]) => {
            const items = biz.photos.filter((p) => p.kind === kind);
            if (!items.length) return null;
            return (
              <div key={kind}>
                <h3>{label}</h3>
                <div className="photo-grid">
                  {items.map((photo) => (
                    <figure className="photo-card" key={photo.url}>
                      <img src={imageUrl(photo.url)} alt={photo.caption || label} />
                      {photo.caption && <figcaption>{photo.caption}</figcaption>}
                    </figure>
                  ))}
                </div>
              </div>
            );
          })}
        </>
      )}

      {(biz.amenities || []).length > 0 && (
        <>
          <h2>Amenities &amp; vibe</h2>
          <div className="chips">
            {biz.amenities.map((key) => (
              <span key={key} className="chip passive">
                <span>{amenityIcon(key)}</span> {amenityLabel(key)}
              </span>
            ))}
          </div>
        </>
      )}

      {biz.is_approved && (user ? (
        <button className="btn secondary" onClick={toggleFavorite}>
          {biz.is_favorited ? '♥ Saved — click to remove' : '♡ Save this spot'}
        </button>
      ) : (
        <Link className="btn secondary" to="/auth/login">Log in to save</Link>
      ))}

      <h2>Location</h2>
      <MapEmbed lat={biz.latitude} lng={biz.longitude} name={biz.name} />

      <h2>Menu</h2>
      <div className="grid">
        {(biz.products || []).map((p) => <ProductCard key={p.id} product={p} />)}
        {!(biz.products || []).length && <p>No menu items yet.</p>}
      </div>

      <h2>Seller posts 📸</h2>
      {postError ? <p role="status">{postError}</p> : !posts ? <p>Loading posts…</p>
        : posts.length ? posts.map((p) => (
          <div id={`post-${p.id}`} key={p.id}><PostCard post={p} readOnly={!biz.is_approved} /></div>
        ))
          : <p>No posts from this spot yet.</p>}

      <h2>
        Reviews{' '}
        {biz.is_approved && <Link to={`/business/${id}/review`}>
          {biz.my_review ? 'Edit your review' : 'Write one'}
        </Link>}
      </h2>
      {reviewError ? <p role="status">{reviewError}</p> : !reviews ? <p>Loading reviews…</p>
        : !reviews.length ? <p>No reviews yet.</p> : reviews.map((r) => (
        <ReviewCard key={r.id} review={r}
          canDelete={Boolean(user && (user.id === r.user_id || user.role === 'admin'))}
          onDelete={removeReview} />
      ))}
    </>
  );
}
