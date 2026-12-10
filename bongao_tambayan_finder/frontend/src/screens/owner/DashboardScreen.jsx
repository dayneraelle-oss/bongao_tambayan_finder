import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import businessService from '../../services/businessService.js';
import BusinessCard from '../../components/business/BusinessCard.jsx';
import Button from '../../components/common/Button.jsx';
import InputField from '../../components/common/InputField.jsx';
import LocationPicker from '../../components/common/LocationPicker.jsx';
import { AMENITIES } from '../../constants/catalog.js';
import { getError } from '../../utils/helpers.js';

const CATS = ['cafe', 'restaurant', 'carinderia', 'milk-tea', 'bakeshop', 'beach', 'park', 'viewpoint', 'market', 'other'];

const emptyForm = {
  name: '', category: 'cafe', description: '', barangay: '', address: '',
  contact: '', opening_hours: '', price_range: '₱', latitude: '', longitude: '',
};

export default function DashboardScreen() {
  const [mine, setMine] = useState([]);
  const [msg, setMsg] = useState('');
  const [form, setForm] = useState(emptyForm);
  const [amenities, setAmenities] = useState([]);
  const [image, setImage] = useState(null);
  const [loadError, setLoadError] = useState('');

  const load = () => businessService.mine()
    .then((r) => { setMine(r.data); setLoadError(''); })
    .catch((e) => setLoadError(getError(e, 'Could not load your spots')));
  useEffect(() => { load(); }, []);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  const setLocation = ({ latitude, longitude, address }) => setForm((prev) => ({
    ...prev,
    ...(latitude !== undefined ? { latitude: String(latitude) } : {}),
    ...(longitude !== undefined ? { longitude: String(longitude) } : {}),
    ...(address !== undefined ? { address } : {}),
  }));
  const toggleAmenity = (key) => setAmenities((prev) =>
    prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]);

  const totals = mine.reduce((acc, b) => ({
    views: acc.views + (b.view_count || 0),
    reviews: acc.reviews + (b.total_reviews || 0),
    favorites: acc.favorites + (b.total_favorites || 0),
  }), { views: 0, reviews: 0, favorites: 0 });
  const pending = mine.filter((b) => !b.is_approved).length;
  const verified = mine.filter((b) => b.is_verified).length;

  return (
    <>
      <h1>Owner dashboard</h1>
      {loadError && <p className="error-msg">{loadError}</p>}

      <div className="stat-row">
        <div className="stat"><b>{mine.length}</b><span>My spots</span></div>
        <div className="stat"><b>{totals.views}</b><span>Total views</span></div>
        <div className="stat"><b>{totals.reviews}</b><span>Reviews</span></div>
        <div className="stat"><b>{totals.favorites}</b><span>Saved by users</span></div>
        <div className="stat"><b>{verified}</b><span>Verified</span></div>
        <div className="stat"><b>{pending}</b><span>Awaiting approval</span></div>
      </div>

      <h2>Register a business profile</h2>
      <form onSubmit={async (e) => {
        e.preventDefault();
        const fd = new FormData();
        Object.entries(form).forEach(([k, v]) => v !== '' && fd.append(k, v));
        fd.set('amenities', JSON.stringify(amenities));
        if (image) fd.append('image', image);
        try {
          const r = await businessService.create(fd);
          setMsg(r.message);
          setForm(emptyForm); setAmenities([]); setImage(null);
          e.target.reset(); load();
        } catch (err) { setMsg(getError(err)); }
      }}>
        <InputField label="Business name*" value={form.name} onChange={set('name')} required />
        <label className="field"><span>Category*</span>
          <select value={form.category} onChange={set('category')}>
            {CATS.map((c) => <option key={c}>{c}</option>)}
          </select>
        </label>
        <InputField label="Barangay" value={form.barangay} onChange={set('barangay')} />
        <InputField label="Address / landmark" value={form.address} onChange={set('address')} />
        <InputField label="Contact" value={form.contact} onChange={set('contact')} />
        <InputField label="Opening hours" value={form.opening_hours} onChange={set('opening_hours')} />
        <label className="field"><span>Price range</span>
          <select value={form.price_range} onChange={set('price_range')}>
            <option value="₱">₱ budget</option><option value="₱₱">₱₱ mid</option><option value="₱₱₱">₱₱₱ premium</option>
          </select>
        </label>
        <div className="field">
          <span>Location on the map</span>
          <LocationPicker
            latitude={form.latitude}
            longitude={form.longitude}
            onChange={setLocation}
          />
        </div>
        <div className="field">
          <span>Amenities &amp; vibe</span>
          <div className="chips">
            {AMENITIES.map((a) => (
              <button type="button" key={a.key}
                className={`chip${amenities.includes(a.key) ? ' active' : ''}`}
                onClick={() => toggleAmenity(a.key)}>
                <span>{a.icon}</span> {a.label}
              </button>
            ))}
          </div>
        </div>
        <label className="field"><span>Photo of your place (max 10 MB)</span>
          <input type="file" accept="image/*" onChange={(e) => setImage(e.target.files[0])} />
        </label>
        <Button>Create spot</Button>
      </form>
      {msg && <p>{msg}</p>}

      <h2>My spots ({mine.length})</h2>
      <div className="grid">{mine.map((b) => <BusinessCard key={b.id} business={b} />)}</div>
      {mine.map((b) => (
        <p key={b.id} className="owner-links">
          <b>{b.name}</b>{' '}
          {b.is_verified
            ? <span className="badge verified">✓ Verified</span>
            : <span className="badge muted">Unverified</span>}{' '}
          {!b.is_approved && <span className="badge warning">Pending approval</span>}{' '}
          <Link to={`/owner/business/${b.id}`}>Manage</Link> ·{' '}
          <Link className="btn btn-secondary btn-sm" to={`/owner/business/${b.id}#photos`}>📷 Upload photos</Link> ·{' '}
          <Link to={`/owner/business/${b.id}/products/new`}>+ Add product</Link> ·{' '}
          <Link to={`/owner/business/${b.id}/hours`}>Hours &amp; map</Link> ·{' '}
          <Link to={`/owner/business/${b.id}/amenities`}>Details &amp; amenities</Link> ·{' '}
          <Link to={`/business/${b.id}`}>Public page</Link>
        </p>
      ))}
      {!mine.length && <p>No business profile yet. Create one above.</p>}
    </>
  );
}
