export function hasMapLocation({ latitude, longitude }) {
  const valid = (value, limit) => (typeof value === 'number' || typeof value === 'string')
    && String(value).trim() !== '' && Number.isFinite(Number(value)) && Math.abs(Number(value)) <= limit;
  return valid(latitude, 90) && valid(longitude, 180);
}

export function mapPinIcon(L) {
  return L.divIcon({
    className: 'tambayan-pin',
    html: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 32" aria-hidden="true"><path d="M12 30S1 19 1 12a11 11 0 1 1 22 0c0 7-11 18-11 18Z"/><circle cx="12" cy="12" r="4"/></svg>',
    iconSize: [24, 32], iconAnchor: [12, 31], popupAnchor: [0, -30],
  });
}
