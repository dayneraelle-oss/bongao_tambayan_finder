const PHOTON = 'https://photon.komoot.io';
const CACHE_LIMIT = 200;
const cache = new Map();
let requestQueue = Promise.resolve();
let nextRequestAt = 0;

function cached(key, fetchValue) {
  if (cache.has(key)) return Promise.resolve(cache.get(key));
  return fetchValue().then((value) => {
    cache.set(key, value);
    if (cache.size > CACHE_LIMIT) cache.delete(cache.keys().next().value);
    return value;
  });
}

function photonFetch(url) {
  const request = requestQueue.then(async () => {
    const wait = Math.max(0, nextRequestAt - Date.now());
    if (wait) await new Promise((resolve) => window.setTimeout(resolve, wait));
    nextRequestAt = Date.now() + 1000;
    const response = await fetch(url, { headers: { Accept: 'application/geo+json, application/json' } });
    if (response.status === 429) {
      throw new Error('Location search is temporarily rate-limited. Please wait a moment and try again.');
    }
    if (!response.ok) throw new Error(`Location lookup failed (${response.status}).`);
    return response.json();
  });
  requestQueue = request.catch(() => {});
  return request;
}

function formatPlace(properties = {}) {
  const street = [properties.housenumber, properties.street].filter(Boolean).join(' ');
  return [...new Set([
    properties.name,
    street,
    properties.district,
    properties.city,
    properties.county,
    properties.state,
    properties.country,
  ].filter(Boolean))].join(', ');
}

function mapFeature(feature) {
  const [lng, lat] = feature.geometry?.coordinates || [];
  return {
    key: `${feature.properties?.osm_type || 'place'}-${feature.properties?.osm_id || `${lat}-${lng}`}`,
    label: formatPlace(feature.properties) || 'Unnamed place',
    lat: Number(lat),
    lng: Number(lng),
  };
}

export async function searchPlaces(query) {
  const q = String(query || '').trim();
  if (!q) return { provider: 'photon', results: [] };
  const key = `search:${q.toLocaleLowerCase()}`;
  const results = await cached(key, async () => {
    const params = new URLSearchParams({
      q,
      limit: '6',
      lang: 'en',
      countrycode: 'PH',
      lat: '5.029',
      lon: '119.773',
      zoom: '10',
    });
    const data = await photonFetch(`${PHOTON}/api/?${params}`);
    return (data.features || []).map(mapFeature).filter((place) =>
      Number.isFinite(place.lat) && Number.isFinite(place.lng));
  });
  return { provider: 'photon', results };
}

export async function reverseGeocode(lat, lng) {
  const latitude = Number(lat);
  const longitude = Number(lng);
  const key = `reverse:${latitude.toFixed(4)},${longitude.toFixed(4)}`;
  return cached(key, async () => {
    const params = new URLSearchParams({
      lat: String(latitude), lon: String(longitude), lang: 'en',
    });
    const data = await photonFetch(`${PHOTON}/reverse?${params}`);
    return formatPlace(data.features?.[0]?.properties) || null;
  });
}
