import { useState } from 'react';
import businessService from '../../services/businessService.js';
import Button from '../../components/common/Button.jsx';
import InputField from '../../components/common/InputField.jsx';
import LocationPicker from '../../components/common/LocationPicker.jsx';
import { getError } from '../../utils/helpers.js';
import { hasMapLocation } from '../../utils/mapLocation.js';
import BusinessEditor from './BusinessEditor.jsx';
import { WEEKDAYS } from '../../utils/weeklyHours.js';

export default function ManageHoursScreen() {
  return <BusinessEditor Form={HoursForm} />;
}

function HoursForm({ id, biz }) {
  const pinned = hasMapLocation(biz);
  const [locationKey, setLocationKey] = useState(0);
  const [form, setForm] = useState({
    opening_hours: biz.opening_hours || '', barangay: biz.barangay || '',
    address: biz.address || '', latitude: pinned ? biz.latitude : '',
    longitude: pinned ? biz.longitude : '',
  });
  const [msg, setMsg] = useState('');
  const [hours, setHours] = useState(() => Object.fromEntries(WEEKDAYS.map(([day]) => {
    const row = biz.hours?.find((entry) => entry?.day === day);
    return [day, { mode: !row ? 'unknown' : row.closed ? 'closed' :
      row.open === '00:00' && row.close === '24:00' ? 'all-day' : 'timed',
    open: row?.open || '', close: row?.close === '24:00' ? '00:00' : row?.close || '' }];
  })));
  const setDay = (day, field, value) => setHours((prev) => ({ ...prev,
    [day]: { ...prev[day], [field]: value },
  }));

  const set = (k) => (e) => setForm((prev) => ({ ...prev, [k]: e.target.value }));
  const setLocation = ({ latitude, longitude, address }) => setForm((prev) => ({
    ...prev,
    ...(latitude !== undefined ? { latitude: String(latitude) } : {}),
    ...(longitude !== undefined ? { longitude: String(longitude) } : {}),
    ...(address !== undefined ? { address } : {}),
  }));

  return (
    <>
      <h1>Hours &amp; location: {biz.name}</h1>
      <form onSubmit={async (e) => {
        e.preventDefault();
        const fd = new FormData();
         Object.entries(form).forEach(([k, v]) => fd.append(k, v));
         fd.append('hours', JSON.stringify(Object.entries(hours).flatMap(([day, row]) => {
           if (row.mode === 'unknown') return [];
           if (row.mode === 'closed') return [{ day, closed: true }];
           if (row.mode === 'all-day') return [{ day, open: '00:00', close: '24:00' }];
           return [{ day, open: row.open, close: row.close === '00:00' ? '24:00' : row.close }];
         })));
        try {
          const r = await businessService.update(id, fd);
          setMsg(r.message);
        } catch (err) { setMsg(getError(err)); }
      }}>
        <InputField label="Hours note (optional)" value={form.opening_hours} onChange={set('opening_hours')} />
        <fieldset className="field">
          <legend>Weekly hours</legend>
          <small>Enter Bongao local time. A closing time before opening means the spot closes the next day.</small>
          {WEEKDAYS.map(([day, label]) => (
            <div key={day} className="search-row wrap">
              <label className="inline-field">{label}
                <select aria-label={label} value={hours[day].mode} onChange={(e) => setDay(day, 'mode', e.target.value)}>
                  <option value="unknown">Not set</option>
                  <option value="closed">Closed</option>
                  <option value="timed">Set times</option>
                  <option value="all-day">Open 24 hours</option>
                </select>
              </label>
              {hours[day].mode === 'timed' && <>
                <label className="inline-field">Opens<input aria-label={`${label} opens`} required type="time" value={hours[day].open} onChange={(e) => setDay(day, 'open', e.target.value)} /></label>
                <label className="inline-field">Closes<input aria-label={`${label} closes`} required type="time" value={hours[day].close} onChange={(e) => setDay(day, 'close', e.target.value)} /></label>
              </>}
            </div>
          ))}
        </fieldset>
        <InputField label="Barangay" value={form.barangay} onChange={set('barangay')} />
        <InputField label="Address" value={form.address} onChange={set('address')} />
        <div className="field">
          <span>Location on the map</span>
          <LocationPicker
            key={locationKey}
            address={form.address}
            latitude={form.latitude}
            longitude={form.longitude}
            onChange={setLocation}
          />
          {hasMapLocation(form) ? (
            <button type="button" className="btn secondary btn-sm" onClick={() => {
              setForm((prev) => ({ ...prev, latitude: '', longitude: '' }));
              setLocationKey((key) => key + 1);
            }}>Remove pin</button>
          ) : <p className="badge warning">No map pin — this listing won’t appear on the public map.</p>}
          <small>Choose a match or drop a pin, then save. Approved listings appear on the public map.</small>
        </div>
        <Button>Save</Button>
      </form>
      {msg && <p role="status">{msg}</p>}
    </>
  );
}
