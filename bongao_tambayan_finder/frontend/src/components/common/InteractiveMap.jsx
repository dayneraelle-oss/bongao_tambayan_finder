import { useEffect, useRef, useState } from 'react';
import 'leaflet/dist/leaflet.css';
import { categoryLabel } from '../../constants/catalog.js';
import { appPath } from '../../utils/appBase.js';

const DEFAULT_CENTER = [5.029, 119.773];

const escapeHtml = (value) => String(value ?? '').replace(/[&<>"']/g, (c) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
}[c]));

function popupHtml(spot) {
  return `
    <div class="map-popup">
      <b>${escapeHtml(spot.name)}</b>
      <div>${escapeHtml(categoryLabel(spot.category))} - ${escapeHtml(spot.barangay || '')}</div>
      <div>Rating ${Number(spot.avg_rating || 0).toFixed(1)} - Views ${spot.view_count || 0}</div>
      <a href="${escapeHtml(appPath(`/business/${encodeURIComponent(spot.id)}`))}">View spot</a>
    </div>`;
}

export default function InteractiveMap({ spots = [], selectedId = null, height = 420, center = null }) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const layerRef = useRef(null);
  const markersRef = useRef({});
  const fittedRef = useRef(false);
  const [mapReady, setMapReady] = useState(false);

  useEffect(() => {
    let cancelled = false;
    let map;
    let resizeTimer;
    (async () => {
      const L = (await import('leaflet')).default;
      if (cancelled || !containerRef.current) return;
      map = L.map(containerRef.current, { scrollWheelZoom: true })
        .setView(DEFAULT_CENTER, 13);
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>',
      }).addTo(map);
      mapRef.current = map;
      setMapReady(true);
      resizeTimer = window.setTimeout(() => map.invalidateSize(), 0);
    })();
    return () => {
      cancelled = true;
      if (resizeTimer) window.clearTimeout(resizeTimer);
      map?.remove();
      mapRef.current = null;
      layerRef.current = null;
      markersRef.current = {};
      fittedRef.current = false;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    // Leaflet is dynamically imported, so load its layer APIs here too.
    if (layerRef.current) layerRef.current.remove();
    let cancelled = false;
    (async () => {
      const Leaflet = (await import('leaflet')).default;
      if (cancelled || !mapRef.current) return;
      const located = spots.filter((spot) => Number.isFinite(Number(spot.latitude))
        && Number.isFinite(Number(spot.longitude))
        && spot.latitude !== null && spot.longitude !== null);
      const group = Leaflet.layerGroup().addTo(map);
      layerRef.current = group;
      markersRef.current = {};
      const pinIcon = Leaflet.divIcon({
        className: 'tambayan-pin', html: '<span></span>',
        iconSize: [22, 22], iconAnchor: [11, 11], popupAnchor: [0, -12],
      });
      located.forEach((spot) => {
        const marker = Leaflet.marker(
          [Number(spot.latitude), Number(spot.longitude)], { icon: pinIcon },
        ).addTo(group);
        marker.bindPopup(popupHtml(spot));
        markersRef.current[spot.id] = marker;
      });
      if (located.length && !fittedRef.current) {
        const bounds = Leaflet.latLngBounds(located.map((spot) => [
          Number(spot.latitude), Number(spot.longitude),
        ]));
        map.fitBounds(bounds.pad(0.2), { maxZoom: 15 });
        fittedRef.current = true;
      }
      if (selectedId != null && markersRef.current[selectedId]) {
        const marker = markersRef.current[selectedId];
        map.setView(marker.getLatLng(), 15);
        marker.openPopup();
      }
    })();
    return () => { cancelled = true; };
  }, [spots, selectedId, mapReady]);

  useEffect(() => {
    const map = mapRef.current;
    if (map && center) map.setView(center, 14);
  }, [center]);

  return (
    <div className="map-wrap">
      <div ref={containerRef} className="interactive-map" style={{ height }} />
      {!spots.some((spot) => spot.latitude != null && spot.longitude != null) && (
        <p className="muted">No spots have map coordinates yet.</p>
      )}
    </div>
  );
}
