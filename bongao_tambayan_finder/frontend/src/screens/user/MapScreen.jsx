import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import businessService from '../../services/businessService.js';
import InteractiveMap from '../../components/common/InteractiveMap.jsx';
import LoadingSpinner from '../../components/common/LoadingSpinner.jsx';
import { getError } from '../../utils/helpers.js';
import { categoryLabel } from '../../constants/catalog.js';

const RADII = [5, 10, 25, 50, 100];

export default function MapScreen() {
  const [params] = useSearchParams();
  const [spots, setSpots] = useState([]);
  const [selected, setSelected] = useState(null);
  const [loading, setLoading] = useState(true);
  const [locating, setLocating] = useState(false);
  const [radius, setRadius] = useState(25);
  const [center, setCenter] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    businessService.search({ has_location: '1', per_page: 50, sort_by: 'rating' })
      .then((r) => {
        if (!active) return;
        const items = r.data.items;
        setSpots(items);
        const wanted = Number(params.get('spot'));
        setSelected(items.find((s) => s.id === wanted) || items[0] || null);
      })
      .catch((e) => { if (active) setError(getError(e, 'Could not load the map')); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  const locate = () => {
    if (!navigator.geolocation) {
      setError('Your browser does not support location access.');
      return;
    }
    setLocating(true);
    setError('');
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        try {
          const r = await businessService.search({
            has_location: '1', per_page: 50, sort_by: 'distance',
            lat, lng, radius_km: radius,
          });
          const items = r.data.items;
          setSpots(items);
          setSelected(items[0] || null);
          setCenter([lat, lng]);
          if (!items.length) {
            setError(`No spots within ${radius} km. Try a larger radius.`);
          }
        } catch (e) {
          setError(getError(e, 'Could not load nearby spots'));
        } finally {
          setLocating(false);
        }
      },
      () => {
        setLocating(false);
        setError('Location permission denied. Allow access and try again.');
      },
      { enableHighAccuracy: true, timeout: 10000 },
    );
  };

  const changeRadius = async (km) => {
    setRadius(km);
    if (!center) return;
    try {
      const r = await businessService.search({
        has_location: '1', per_page: 50, sort_by: 'distance',
        lat: center[0], lng: center[1], radius_km: km,
      });
      const items = r.data.items;
      setSpots(items);
      setSelected(items[0] || null);
      setError(items.length ? '' : `No spots within ${km} km. Try a larger radius.`);
    } catch (e) {
      setError(getError(e, 'Could not load nearby spots'));
    }
  };

  if (loading) return <LoadingSpinner />;

  return (
    <>
      <h1>Tambayan map</h1>
      <p className="muted">
        Explore every spot on the map, or use your location to find the nearest tambayan.
      </p>
      <div className="search-row wrap" style={{ marginBottom: 12 }}>
        <button type="button" className="btn" onClick={locate} disabled={locating}>
          {locating ? 'Locating…' : center ? '📍 Update my location' : '📍 Near me'}
        </button>
        <label className="inline-field">
          <span>Within</span>
          <select value={radius} onChange={(e) => changeRadius(Number(e.target.value))}>
            {RADII.map((r) => <option key={r} value={r}>{r} km</option>)}
          </select>
        </label>
        {center && <span className="muted">Showing spots nearest to you</span>}
      </div>
      {error && <p className="error-msg">{error}</p>}
      {!spots.length && !error && <p>No spots with map coordinates yet.</p>}
      <div className="map-layout">
        <div className="map-list">
          {spots.map((s) => (
            <button
              key={s.id}
              type="button"
              className={`map-list-item${selected?.id === s.id ? ' active' : ''}`}
              onClick={() => setSelected(s)}
            >
              <b>{s.name}</b>
              <span>{categoryLabel(s.category)} · {s.barangay}</span>
              <span className="stars">
                {'★'.repeat(Math.round(s.avg_rating))} {Number(s.avg_rating).toFixed(1)}
                {s.distance_km != null ? ` · 📍 ${s.distance_km} km` : ''}
              </span>
            </button>
          ))}
        </div>
        <div className="map-panel">
          <InteractiveMap spots={spots} selectedId={selected?.id} center={center} height={380} />
          {selected ? (
            <>
              <h2 style={{ marginTop: 12 }}>{selected.name}</h2>
              <p className="muted">{selected.address || selected.barangay}</p>
              <p>
                <Link className="btn btn-sm" to={`/business/${selected.id}`}>View spot details</Link>{' '}
                <Link className="btn secondary btn-sm" to={`/map?spot=${selected.id}`}>Permalink</Link>{' '}
                <a className="btn secondary btn-sm" target="_blank" rel="noreferrer"
                  href={`https://www.openstreetmap.org/directions?to=${selected.latitude}%2C${selected.longitude}`}>
                  🧭 Directions
                </a>
              </p>
            </>
          ) : <p>Select a spot from the list.</p>}
        </div>
      </div>
    </>
  );
}
