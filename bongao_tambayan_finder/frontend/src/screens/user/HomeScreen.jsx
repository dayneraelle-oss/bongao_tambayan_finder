import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import businessService from '../../services/businessService.js';
import postService from '../../services/postService.js';
import BusinessCard from '../../components/business/BusinessCard.jsx';
import PostCard from '../../components/business/PostCard.jsx';
import LoadingSpinner from '../../components/common/LoadingSpinner.jsx';
import useAuth from '../../hooks/useAuth.js';
import { AMENITY_MAP, QUICK_FILTERS } from '../../constants/catalog.js';

export default function HomeScreen() {
  const { user } = useAuth();
  const [top, setTop] = useState([]);
  const [saved, setSaved] = useState([]);
  const [feed, setFeed] = useState(null);
  const [feedError, setFeedError] = useState(false);
  const [recommendationError, setRecommendationError] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setRecommendationError(false);
    setFeedError(false);
    businessService.recommended(user?.id)
      .then(({ data }) => {
        if (active) { setTop(data.top_rated); setSaved(data.most_favorited); }
      })
      .catch(() => { if (active) setRecommendationError(true); })
      .finally(() => { if (active) setLoading(false); });
    postService.feed({ per_page: 6 })
      .then(({ data }) => { if (active) setFeed(data.items); })
      .catch(() => { if (active) setFeedError(true); });
    return () => { active = false; };
  }, [user?.id]);

  return (
    <>
      <section className="hero">
        <h1>Find your tambayan in Bongao</h1>
        <p>
          Discover sunset views, seaside cafes, seafood spots, and acoustic
          nights across Bongao, Tawi-Tawi.
        </p>
        <div className="pills">
          {QUICK_FILTERS.map((key) => (
            <Link key={key} className="pill" to={`/search?amenities=${key}`}>
              <span className="ico">{AMENITY_MAP[key]?.icon}</span>
              {AMENITY_MAP[key]?.label}
            </Link>
          ))}
        </div>
        <div className="hero-actions">
          <Link className="btn" to="/search">Browse all spots</Link>
          <Link className="btn secondary" to="/map">Open map</Link>
          {!user && (
            <Link className="btn secondary" to="/auth/role">List your business</Link>
          )}
        </div>
      </section>

      {loading ? <LoadingSpinner /> : recommendationError ? (
        <p role="status">Could not load recommendations. <Link to="/search">Browse spots</Link></p>
      ) : (
        <>
          <h2 className="section-title">Top rated spots</h2>
          <div className="grid">
            {top.map((b) => <BusinessCard key={b.id} business={b} />)}
            {!top.length && <p>No spots yet. Owners can add the first one!</p>}
          </div>

          <h2 className="section-title">Most saved</h2>
          <div className="grid">
            {saved.map((b) => <BusinessCard key={b.id} business={b} />)}
          </div>
        </>
      )}

      <h2 className="section-title">Latest from sellers 📸</h2>
      {feedError ? <p role="status">Could not load seller posts.</p>
        : !feed ? <LoadingSpinner />
          : feed.length ? <div className="feed-list">{feed.map((p) => <PostCard key={p.id} post={p} />)}</div>
            : <p>No seller posts yet — be the first spot to share a photo!</p>}
    </>
  );
}
