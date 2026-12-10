import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import businessService from '../../services/businessService.js';
import Button from '../../components/common/Button.jsx';
import InputField from '../../components/common/InputField.jsx';
import LocationPicker from '../../components/common/LocationPicker.jsx';
import { getError } from '../../utils/helpers.js';

export default function ManageHoursScreen() {
  const { id } = useParams();
  const [biz, setBiz] = useState(null);
  const [form, setForm] = useState({
    opening_hours: '', barangay: '', address: '', latitude: '', longitude: '',
  });
  const [msg, setMsg] = useState('');

  useEffect(() => {
    businessService.get(id).then((r) => {
      const b = r.data;
      setBiz(b);
      setForm({
        opening_hours: b.opening_hours || '',
        barangay: b.barangay || '',
        address: b.address || '',
        latitude: b.latitude ?? '',
        longitude: b.longitude ?? '',
      });
    });
  }, [id]);
  if (!biz) return <p>Loading...</p>;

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
        Object.entries(form).forEach(([k, v]) => v !== '' && fd.append(k, v));
        try {
          const r = await businessService.update(id, fd);
          setMsg(r.message);
        } catch (err) { setMsg(getError(err)); }
      }}>
        <InputField label="Opening hours" value={form.opening_hours} onChange={set('opening_hours')} />
        <InputField label="Barangay" value={form.barangay} onChange={set('barangay')} />
        <InputField label="Address" value={form.address} onChange={set('address')} />
        <div className="field">
          <span>Location on the map</span>
          <LocationPicker
            latitude={form.latitude}
            longitude={form.longitude}
            onChange={setLocation}
          />
        </div>
        <Button>Save</Button>
      </form>
      {msg && <p>{msg}</p>}
    </>
  );
}
