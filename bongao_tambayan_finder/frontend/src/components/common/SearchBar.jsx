import { useState } from 'react';
import { AMENITIES } from '../../constants/catalog.js';

const PRICES = [
  { value: '', label: 'Any price' },
  { value: '₱', label: '₱ budget' },
  { value: '₱₱', label: '₱₱ mid-range' },
  { value: '₱₱₱', label: '₱₱₱ premium' },
];

const SORTS = [
  { value: 'rating', label: 'Top rated' },
  { value: 'favorites', label: 'Most saved' },
  { value: 'newest', label: 'Newest' },
  { value: 'name', label: 'A-Z' },
  { value: 'distance', label: 'Nearest' },
];

const RADII = [5, 10, 25, 50, 100];

export default function SearchBar({ initial = {}, categories = [], onSearch }) {
  const [q, setQ] = useState(initial.q || '');
  const [category, setCategory] = useState(initial.category || '');
  const [barangay, setBarangay] = useState(initial.barangay || '');
  const [selected, setSelected] = useState(
    initial.amenities ? String(initial.amenities).split(',').filter(Boolean) : [],
  );
  const [minRating, setMinRating] = useState(initial.min_rating || '');
  const [priceRange, setPriceRange] = useState(initial.price_range || '');
  const [sortBy, setSortBy] = useState(initial.sort_by || 'rating');
  const [verifiedOnly, setVerifiedOnly] = useState(
    ['1', 'true', 'yes'].includes(String(initial.verified_only ?? '').toLowerCase()));
  const [openNow, setOpenNow] = useState(
    ['1', 'true', 'yes'].includes(String(initial.open_now ?? '').toLowerCase()));
  const [coords, setCoords] = useState(
    initial.lat && initial.lng
      ? { lat: Number(initial.lat), lng: Number(initial.lng) } : null,
  );
  const [radiusKm, setRadiusKm] = useState(initial.radius_km || 25);
  const [locating, setLocating] = useState(false);

  const toggle = (key) => setSelected((prev) =>
    prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]);

  const buildParams = (override = {}) => {
    const params = {
      q: q.trim(),
      category,
      barangay: barangay.trim(),
      min_rating: minRating,
      price_range: priceRange,
      sort_by: sortBy,
      amenities: selected.join(','),
    };
    if (verifiedOnly) params.verified_only = '1';
    if (openNow) params.open_now = '1';
    if (coords) {
      params.lat = coords.lat;
      params.lng = coords.lng;
      params.radius_km = radiusKm;
    }
    return { ...params, ...override };
  };

  const submit = (e) => {
    e.preventDefault();
    onSearch(buildParams());
  };

  const useNearMe = () => {
    if (!navigator.geolocation) {
      alert('Your browser does not support location access.');
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const next = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        setCoords(next);
        setSortBy('distance');
        setLocating(false);
        onSearch(buildParams({
          ...next, radius_km: radiusKm, sort_by: 'distance',
        }));
      },
      () => {
        setLocating(false);
        alert('Could not get your location. Allow location access and try again.');
      },
      { enableHighAccuracy: true, timeout: 10000 },
    );
  };

  return (
    <form className="search-filters" onSubmit={submit}>
      <div className="search-row">
        <input
          placeholder="Search cafes, beaches, seafood..."
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
        <select value={category} onChange={(e) => setCategory(e.target.value)}>
          <option value="">All categories</option>
          {categories.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
        <input
          placeholder="Barangay"
          value={barangay}
          onChange={(e) => setBarangay(e.target.value)}
        />
        <button className="btn" type="submit">Search</button>
      </div>

      <div className="filter-group">
        <span className="filter-label">Vibe &amp; amenities</span>
        <div className="chips">
          {AMENITIES.map((a) => (
            <button
              type="button"
              key={a.key}
              className={`chip${selected.includes(a.key) ? ' active' : ''}`}
              onClick={() => toggle(a.key)}
            >
              <span>{a.icon}</span> {a.label}
            </button>
          ))}
        </div>
      </div>

      <div className="search-row wrap">
        <label className="inline-field">
          <span>Min rating</span>
          <select value={minRating} onChange={(e) => setMinRating(e.target.value)}>
            <option value="">Any</option>
            {[4, 3, 2].map((n) => <option key={n} value={n}>{n}+ stars</option>)}
          </select>
        </label>
        <label className="inline-field">
          <span>Price</span>
          <select value={priceRange} onChange={(e) => setPriceRange(e.target.value)}>
            {PRICES.map((p) => <option key={p.value} value={p.value}>{p.label}</option>)}
          </select>
        </label>
        <label className="inline-field">
          <span>Sort by</span>
          <select value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
            {SORTS.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
          </select>
        </label>
        <label className="check-field">
          <input
            type="checkbox"
            checked={verifiedOnly}
            onChange={(e) => setVerifiedOnly(e.target.checked)}
          />
          <span>Verified spots only</span>
        </label>
        <label className="check-field">
          <input type="checkbox" checked={openNow} onChange={(e) => setOpenNow(e.target.checked)} />
          <span>Open now</span>
        </label>
        <button type="button" className="btn secondary btn-sm"
          onClick={useNearMe} disabled={locating}>
          {locating ? 'Locating…' : coords ? '📍 Update location' : '📍 Near me'}
        </button>
        {coords && (
          <label className="inline-field">
            <span>Within</span>
            <select value={radiusKm} onChange={(e) => setRadiusKm(Number(e.target.value))}>
              {RADII.map((r) => <option key={r} value={r}>{r} km</option>)}
            </select>
          </label>
        )}
      </div>
    </form>
  );
}
