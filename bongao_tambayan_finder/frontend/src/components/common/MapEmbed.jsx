import { useEffect, useRef } from 'react';
import 'leaflet/dist/leaflet.css';
import { hasMapLocation, mapPinIcon } from '../../utils/mapLocation.js';

const escapeHtml = (value) => String(value ?? '').replace(/[&<>"']/g, (c) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
}[c]));

export default function MapEmbed({ lat, lng, name, height = 280 }) {
  const mapRef = useRef(null);
  const containerRef = useRef(null);
  const latitude = Number(lat);
  const longitude = Number(lng);
  const hasCoordinates = hasMapLocation({ latitude: lat, longitude: lng });

  useEffect(() => {
    if (!hasCoordinates || !containerRef.current) return undefined;
    let cancelled = false;
    let map;
    let resizeTimer;
    (async () => {
      const L = (await import('leaflet')).default;
      if (cancelled || !containerRef.current) return;
      map = L.map(containerRef.current, { scrollWheelZoom: true })
        .setView([latitude, longitude], 16);
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>',
      }).addTo(map);
      L.marker([latitude, longitude], { icon: mapPinIcon(L), title: name, alt: name })
        .addTo(map).bindPopup(escapeHtml(name)).openPopup();
      mapRef.current = map;
      resizeTimer = window.setTimeout(() => map.invalidateSize(), 0);
    })();
    return () => {
      cancelled = true;
      if (resizeTimer) window.clearTimeout(resizeTimer);
      map?.remove();
      mapRef.current = null;
    };
  }, [hasCoordinates, latitude, longitude, name]);

  if (!hasCoordinates) return <p className="muted">This spot has no map coordinates yet.</p>;

  const openMap = `https://www.openstreetmap.org/?mlat=${latitude}&mlon=${longitude}#map=16/${latitude}/${longitude}`;
  const directions = `https://www.openstreetmap.org/directions?to=${latitude}%2C${longitude}`;
  return (
    <div className="map-embed">
      <div ref={containerRef} style={{ height }} aria-label={`Map of ${name}`} />
      <div className="map-links">
        <a className="btn btn-sm" href={directions} target="_blank" rel="noreferrer">
          Get directions
        </a>
        <a className="btn secondary btn-sm" href={openMap} target="_blank" rel="noreferrer">
          Open in OpenStreetMap
        </a>
      </div>
    </div>
  );
}
