import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import productService from '../../services/productService.js';
import Button from '../../components/common/Button.jsx';
import InputField from '../../components/common/InputField.jsx';
import LoadingSpinner from '../../components/common/LoadingSpinner.jsx';
import { getError, imageUrl } from '../../utils/helpers.js';

export default function EditProductScreen() {
  const { id, pid } = useParams();
  const nav = useNavigate();
  const [product, setProduct] = useState(null);
  const [image, setImage] = useState(null);
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    productService.get(pid)
      .then((r) => setProduct(r.data))
      .catch((e) => setError(getError(e, 'Product not found')));
  }, [pid]);

  if (error) return <p>{error}</p>;
  if (!product) return <LoadingSpinner />;

  return (
    <>
      <h1>Edit product</h1>
      {product.image && (
        <img src={imageUrl(product.image)} alt={product.name}
          style={{ width: 96, height: 96, objectFit: 'cover', borderRadius: 10 }} />
      )}
      <form onSubmit={async (e) => {
        e.preventDefault();
        const fd = new FormData(e.target);
        if (image) fd.set('image', image);
        try {
          const r = await productService.update(pid, fd);
          setMsg(r.message); setError('');
          nav(`/owner/business/${id}`);
        } catch (err) { setError(getError(err)); }
      }}>
        <InputField label="Name" name="name" defaultValue={product.name} required />
        <InputField label="Price (₱)" name="price" type="number" step="any" min="0"
          defaultValue={product.price} required />
        <InputField label="Description" name="description" defaultValue={product.description} />
        <label className="field"><span>Available?</span>
          <select name="is_available" defaultValue={product.is_available ? '1' : '0'}>
            <option value="1">Yes</option><option value="0">No</option>
          </select>
        </label>
        <label className="field"><span>New food / menu photo (max 10 MB)</span>
          <input type="file" accept="image/*" onChange={(e) => setImage(e.target.files[0])} />
        </label>
        <Button>Save</Button>{' '}
        <Link to={`/owner/business/${id}`}><Button variant="secondary" type="button">Cancel</Button></Link>
      </form>
      {msg && <p>{msg}</p>}
      {error && <p>{error}</p>}
    </>
  );
}
