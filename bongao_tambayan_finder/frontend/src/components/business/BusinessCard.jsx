import { Link } from 'react-router-dom';
import RatingStars from '../common/RatingStars.jsx';
import BusinessAddress from './BusinessAddress.jsx';
import { imageUrl } from '../../utils/helpers.js';
import { hoursStatus } from '../../utils/weeklyHours.js';
import { categoryLabel, amenityIcon, amenityLabel } from '../../constants/catalog.js';

export default function BusinessCard({ business }) {
  const amenities = business.amenities || [];
  return (
    <div className="stall-card">
      {business.image ? (
        <img src={imageUrl(business.image)} alt={business.name} />
      ) : (
        <div className="card-placeholder">🏠</div>
      )}
      <div className="stall-body">
        <div className="badge-row">
          <span className={`badge ${business.is_open_now === true ? 'verified' : 'muted'}`}>{hoursStatus(business.is_open_now)}</span>
          {business.is_verified
            ? <span className="badge verified">✓ Verified</span>
            : <span className="badge muted">Unverified</span>}
          <span className="badge views">👁 {business.view_count || 0}</span>
          {business.distance_km != null && (
            <span className="badge views">📍 {business.distance_km} km</span>
          )}
        </div>
        <h3><Link to={`/business/${business.id}`}>{business.name}</Link></h3>
        <RatingStars value={business.avg_rating} total={business.total_reviews} />
        <p className="meta">
          {categoryLabel(business.category)} · {business.barangay} · {business.price_range}
        </p>
        <BusinessAddress business={business} />
        {amenities.length > 0 && (
          <div className="mini-chips">
            {amenities.slice(0, 3).map((key) => (
              <span key={key} className="mini-chip" title={amenityLabel(key)}>
                {amenityIcon(key)}
              </span>
            ))}
            {amenities.length > 3 && <span className="mini-chip">+{amenities.length - 3}</span>}
          </div>
        )}
        <Link className="btn btn-sm" to={`/business/${business.id}`}>View Spot</Link>
      </div>
    </div>
  );
}
