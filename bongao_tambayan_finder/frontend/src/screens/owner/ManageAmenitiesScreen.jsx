import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import businessService from '../../services/businessService.js';
import Button from '../../components/common/Button.jsx';
import InputField from '../../components/common/InputField.jsx';
import { AMENITIES } from '../../constants/catalog.js';
import { getError } from '../../utils/helpers.js';

export default function ManageAmenitiesScreen() {
  const { id } = useParams();
  const [biz, setBiz] = useState(null);
  const [selected, setSelected] = useState([]);
  const [msg, setMsg] = useState('');
  useEffect(() => {
    businessService.get(id).then((r) => {
      setBiz(r.data);
      setSelected(r.data.amenities || []);
    });
  }, [id]);
  if (!biz) return <p>Loading...</p>;

  const toggle = (key) => setSelected((prev) =>
    prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]);

  return (
    <>
      <h1>Details &amp; amenities: {biz.name}</h1>
      <form onSubmit={async (e) => {
        e.preventDefault();
        const fd = new FormData(e.target);
        fd.set('amenities', JSON.stringify(selected));
        try {
          const r = await businessService.update(id, fd);
          setMsg(r.message);
        } catch (err) { setMsg(getError(err)); }
      }}>
        <InputField label="Description" name="description" defaultValue={biz.description} />
        <InputField label="Contact" name="contact" defaultValue={biz.contact} />
        <label className="field"><span>Price range</span>
          <select name="price_range" defaultValue={biz.price_range}>
            <option value="₱">₱ budget</option><option value="₱₱">₱₱ mid</option><option value="₱₱₱">₱₱₱ premium</option>
          </select>
        </label>

        <div className="field">
          <span>What makes this spot special? (amenities &amp; vibe)</span>
          <div className="chips">
            {AMENITIES.map((a) => (
              <button
                type="button"
                key={a.key}
                className={`chip${selected.includes(a.key) ? ' active' : ''}`}
                onClick={() => toggle(a.key)}
              >
                <span>{a.icon}</span> {a.label}
              </button>
            ))}
          </div>
        </div>

        <Button>Save</Button>
      </form>
      {msg && <p>{msg}</p>}
    </>
  );
}
