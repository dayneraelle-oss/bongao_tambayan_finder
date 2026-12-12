import { useEffect, useRef, useState } from 'react';
import 'leaflet/dist/leaflet.css';
import Button from './Button.jsx';
import { reverseGeocode, searchPlaces } from '../../services/geoService.js';
import { mapPinIcon } from '../../utils/mapLocation.js';

const DEFAULT_CENTER = [5.029, 119.773];
const round6 = (n) => Math.round(n * 1e6) / 1e6;
const toNum = (v) => {
  if (v === '' || v === null || v === undefined) return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
};

export default function LocationPicker({ latitude, longitude, address = '', onChange, height = 320 }) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const markerRef = useRef(null);
  const placeRef = useRef(null);
  const onChangeRef = useRef(onChange);
  const addressRef = useRef(address);
  const placementVersion = useRef(0);
  const lastEmit = useRef({ lat: null, lng: null });
  const reverseTimer = useRef(null);
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [mapReady, setMapReady] = useState(false);
  const [status, setStatus] = useState('');
  const [coords, setCoords] = useState({ lat: toNum(latitude), lng: toNum(longitude) });
  onChangeRef.current = onChange;
  addressRef.current = address;

  const emit = (lat, lng, address) => {
    placementVersion.current += 1;
    const rLat = round6(lat);
    const rLng = round6(lng);
    lastEmit.current = { lat: rLat, lng: rLng };
    setCoords({ lat: rLat, lng: rLng });
    onChangeRef.current?.({ latitude: rLat, longitude: rLng, ...(address ? { address } : {}) });
  };

  useEffect(() => {
    let cancelled = false;
    let map;
    (async () => {
      const L = (await import('leaflet')).default;
      if (cancelled || !containerRef.current) return;
      const initialLat = toNum(latitude);
      const initialLng = toNum(longitude);
      const initial = initialLat !== null && initialLng !== null
        ? [initialLat, initialLng] : DEFAULT_CENTER;
      const pinIcon = mapPinIcon(L);
      map = L.map(containerRef.current, { scrollWheelZoom: true }).setView(
        initial, initialLat !== null ? 15 : 13,
      );
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>',
      }).addTo(map);
      mapRef.current = map;

      const reverse = (lat, lng) => {
        if (reverseTimer.current) clearTimeout(reverseTimer.current);
        if (addressRef.current.trim()) return;
        const version = placementVersion.current;
        // Keep public geocoder traffic low and share the service queue.
        reverseTimer.current = window.setTimeout(async () => {
          try {
            const address = await reverseGeocode(lat, lng);
            if (!cancelled && address && version === placementVersion.current && !addressRef.current.trim()) {
              onChangeRef.current?.({ address });
            }
          } catch { /* coordinates remain usable when address lookup is unavailable */ }
        }, 1100);
      };
      const place = (lat, lng, { fly = false, address = '', shouldReverse = true } = {}) => {
        const rLat = round6(lat);
        const rLng = round6(lng);
        if (!markerRef.current) {
          markerRef.current = L.marker([rLat, rLng], { icon: pinIcon, draggable: true }).addTo(map);
          markerRef.current.on('dragend', () => {
            const point = markerRef.current.getLatLng();
            emit(point.lat, point.lng);
            reverse(point.lat, point.lng);
          });
        } else markerRef.current.setLatLng([rLat, rLng]);
        if (fly) map.setView([rLat, rLng], Math.max(map.getZoom(), 15));
        emit(rLat, rLng, address);
        if (shouldReverse) reverse(rLat, rLng);
      };
      placeRef.current = place;
      map.on('click', (event) => place(event.latlng.lat, event.latlng.lng));
      if (initialLat !== null && initialLng !== null) {
        place(initialLat, initialLng, { shouldReverse: false });
      }
      if (!cancelled) setMapReady(true);
      window.setTimeout(() => map.invalidateSize(), 0);
    })();
    return () => {
      cancelled = true;
      if (reverseTimer.current) clearTimeout(reverseTimer.current);
      map?.remove();
      mapRef.current = null;
      markerRef.current = null;
      placeRef.current = null;
    };
    // Initialize once; subsequent coordinate changes are handled below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const lat = toNum(latitude);
    const lng = toNum(longitude);
    if (!mapReady || lat === null || lng === null) return;
    if (lastEmit.current.lat === round6(lat) && lastEmit.current.lng === round6(lng)) return;
    placeRef.current?.(lat, lng, { fly: true, shouldReverse: false });
  }, [latitude, longitude, mapReady]);

  const runSearch = async (value = query) => {
    const q = value.trim();
    if (!q || searching || !mapReady) return;
    setQuery(q);
    setSearching(true);
    setResults([]);
    setStatus('Searching OpenStreetMap...');
    try {
      const { results: found } = await searchPlaces(q);
      setResults(found);
      setStatus(found.length
        ? `${found.length} result(s) via Photon/OpenStreetMap — pick one to place the pin.`
        : 'No matches. Try a nearby landmark or barangay.');
    } catch (error) {
      setResults([]);
      setStatus(error?.message || 'Search failed. Check your connection and try again.');
    } finally {
      setSearching(false);
    }
  };

  const pickResult = (result) => {
    placeRef.current?.(result.lat, result.lng, { fly: true, address: result.label, shouldReverse: false });
    setResults([]);
    setQuery(result.label || query);
    setStatus('Pin set. Adjust it by clicking or dragging the marker.');
  };

  const useMyLocation = () => {
    if (!navigator.geolocation) { setStatus('Your browser cannot share your location.'); return; }
    setStatus('Locating...');
    navigator.geolocation.getCurrentPosition(
      (position) => {
        placeRef.current?.(position.coords.latitude, position.coords.longitude, { fly: true });
        setStatus('Pin set to your current position.');
      },
      () => setStatus('Location permission denied.'),
      { enableHighAccuracy: true, timeout: 10000 },
    );
  };

  const hasPoint = coords.lat !== null && coords.lng !== null;

  return (
    <div className="location-picker">
      <div className="search-row loc-search">
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          onKeyDown={(event) => { if (event.key === 'Enter') { event.preventDefault(); runSearch(); } }}
          placeholder="Search a place, street, or landmark..."
          aria-label="Search for a location"
        />
        <Button type="button" onClick={() => runSearch()} disabled={searching || !mapReady}>
          {searching ? 'Searching...' : 'Search'}
        </Button>
        <Button type="button" variant="secondary" onClick={() => runSearch(address)}
          disabled={searching || !mapReady || !address.trim()}>
          📍 Find business address
        </Button>
        <Button type="button" variant="secondary" onClick={useMyLocation} disabled={!mapReady}>
          Use my location
        </Button>
      </div>

      {results.length > 0 && (
        <ul className="loc-results">
          {results.map((result) => (
            <li key={result.key}>
              <button type="button" onClick={() => pickResult(result)}>{result.label}</button>
            </li>
          ))}
        </ul>
      )}

      <div ref={containerRef} className="location-map" style={{ height }} />

      <p className="loc-help muted">
        Click the map or drag the pin to set the exact spot.
        {hasPoint && <> Coordinates: <b>{coords.lat.toFixed(6)}, {coords.lng.toFixed(6)}</b></>}
        <span> (OpenStreetMap)</span>
      </p>
      {status && <p className="loc-status muted">{status}</p>}
    </div>
  );
}
