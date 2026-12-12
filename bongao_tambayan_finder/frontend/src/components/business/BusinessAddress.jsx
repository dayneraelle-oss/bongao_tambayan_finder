import { Link } from 'react-router-dom';
import { hasMapLocation } from '../../utils/mapLocation.js';

export default function BusinessAddress({ business }) {
  const address = business.address?.trim() || business.barangay?.trim();
  const located = hasMapLocation(business);
  if (!address && !located) return null;
  const text = <><span className="address-pin" aria-hidden="true">📍</span>{address || 'View on map'}</>;
  if (located && business.is_approved) {
    return <Link className="business-address" to={`/map?spot=${business.id}`}
      aria-label={`View ${business.name} on the map${address ? `: ${address}` : ''}`}>{text}</Link>;
  }
  return <span className="business-address">{text}</span>;
}
