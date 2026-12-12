import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import businessService from '../../services/businessService.js';
import InteractiveMap from '../../components/common/InteractiveMap.jsx';
import LoadingSpinner from '../../components/common/LoadingSpinner.jsx';
import Pagination from '../../components/common/Pagination.jsx';
import { getError } from '../../utils/helpers.js';
import { categoryLabel } from '../../constants/catalog.js';
import { hasMapLocation } from '../../utils/mapLocation.js';

const RADII = [5, 10, 25, 50, 100];

export default function MapScreen() {
  const [params] = useSearchParams();
  const wanted = Number(params.get('spot'));
  return <MapResults key={wanted} wanted={wanted} />;
}

function MapResults({ wanted }) {
  const [spots, setSpots] = useState([]);
  const [meta, setMeta] = useState(null);
  const [page, setPage] = useState(1);
  const [attempt, setAttempt] = useState(0);
  const [selected, setSelected] = useState(null);
  const [loading, setLoading] = useState(true);
  const [locating, setLocating] = useState(false);
  const [radius, setRadius] = useState(25);
  const [center, setCenter] = useState(null);
  const [error, setError] = useState('');
  const [locationError, setLocationError] = useState('');
  const [pinMessage, setPinMessage] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    setPinMessage('');
    const filters = center
      ? { sort_by: 'distance', lat: center[0], lng: center[1], radius_km: radius }
      : { sort_by: 'rating' };
    businessService.search({ has_location: '1', per_page: 50, ...filters, page })
      .then(async (r) => {
        if (!active) return;
        const items = r.data.items.filter(hasMapLocation);
        let target;
        let message = '';
        if (!center && page === 1 && Number.isSafeInteger(wanted) && wanted > 0) {
          target = items.find((spot) => spot.id === wanted);
          // A direct address link must work even if its pin isn't in the first page.
          if (!target) {
            try {
              const { data: linked } = await businessService.get(wanted);
              if (linked?.is_approved && hasMapLocation(linked)) {
                target = linked;
                items.unshift(linked);
              }
            } catch (err) {
              if (err?.response?.status !== 404) message = 'Could not load the linked spot.';
            }
          }
          if (!target && !message) message = 'This spot does not have a public map pin.';
        }
        if (!active) return;
        setSpots(items);
        setMeta(r.data.meta);
        setSelected(target || items[0] || null);
        setPinMessage(message);
      })
      .catch((e) => {
        if (!active) return;
        setSpots([]); setSelected(null); setMeta(null);
        setError(getError(e, 'Could not load the map'));
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [wanted, center, radius, page, attempt]);

  const locate = () => {
    if (!navigator.geolocation) {
      setLocationError('Your browser does not support location access.');
      return;
    }
    setLocating(true);
    setLocationError('');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setPage(1);
        setCenter([pos.coords.latitude, pos.coords.longitude]);
        setLocating(false);
      },
      () => {
        setLocating(false);
        setLocationError('Could not get your location. Allow access and try again.');
      },
      { enableHighAccuracy: true, timeout: 10000 },
    );
  };

  const changeRadius = (km) => {
    setRadius(km);
    if (center) setPage(1);
  };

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
        {center && <button type="button" className="btn secondary" onClick={() => {
          setLocationError(''); setCenter(null); setPage(1);
        }} disabled={locating}>Show all pins</button>}
      </div>
      {locationError && <p className="error-msg" role="alert">{locationError}</p>}
      {loading ? <LoadingSpinner /> : error ? (
        <><p className="error-msg" role="alert">{error}</p>
          <button type="button" className="btn secondary" onClick={() => setAttempt((n) => n + 1)}>Retry</button></>
      ) : <>
      {pinMessage && <p role="status">{pinMessage}</p>}
      {meta && <p role="status">{meta.total} mapped spot{meta.total === 1 ? '' : 's'} found</p>}
      {!spots.length && <p>{meta?.total ? 'No pins on this page.' : center
        ? `No spots within ${radius} km. Try a larger radius.` : 'No spots with map coordinates yet.'}</p>}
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
               <span>{categoryLabel(s.category)} · 📍 {s.address || s.barangay || 'Pinned location'}</span>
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
               <p className="muted">📍 {selected.address || selected.barangay || 'Pinned location'}</p>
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
      <Pagination meta={meta} onPage={setPage} label="Map result pages" />
      </>}
    </>
  );
}
