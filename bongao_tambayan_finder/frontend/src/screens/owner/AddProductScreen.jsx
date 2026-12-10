import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import productService from '../../services/productService.js';
import Button from '../../components/common/Button.jsx';
import InputField from '../../components/common/InputField.jsx';
import { getError } from '../../utils/helpers.js';

export default function AddProductScreen() {
  const { id } = useParams();
  const nav = useNavigate();
  const [image, setImage] = useState(null);
  const [msg, setMsg] = useState('');

  return (
    <>
      <h1>Add product / menu item</h1>
      <form onSubmit={async (e) => {
        e.preventDefault();
        const fd = new FormData(e.target);
        if (image) fd.set('image', image);
        try {
          const r = await productService.create(id, fd);
          alert(r.message); nav(`/owner/business/${id}`);
        } catch (err) { setMsg(getError(err)); }
      }}>
        <InputField label="Name*" name="name" required />
        <InputField label="Price (₱)*" name="price" type="number" step="any" min="0" required />
        <InputField label="Description" name="description" />
        <label className="field"><span>Available?</span>
          <select name="is_available" defaultValue="1">
            <option value="1">Yes</option><option value="0">No</option>
          </select>
        </label>
        <label className="field"><span>Photo of the food / menu item (max 10 MB)</span>
          <input type="file" accept="image/*" onChange={(e) => setImage(e.target.files[0])} />
        </label>
        <Button>Add product</Button>
      </form>
      {msg && <p>{msg}</p>}
    </>
  );
}
