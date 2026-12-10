import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import businessService from '../../services/businessService.js';
import productService from '../../services/productService.js';
import postService from '../../services/postService.js';
import ProductCard from '../../components/business/ProductCard.jsx';
import PostCard from '../../components/business/PostCard.jsx';
import Button from '../../components/common/Button.jsx';
import InputField from '../../components/common/InputField.jsx';
import { getError, imageUrl } from '../../utils/helpers.js';

const CATS = ['cafe', 'restaurant', 'carinderia', 'milk-tea', 'bakeshop',
  'beach', 'park', 'viewpoint', 'market', 'other'];
const PHOTO_KINDS = [['spot', 'Spot / place'], ['menu', 'Menu'], ['food', 'Food']];

export default function ManageBusinessScreen() {
  const { id } = useParams();
  const nav = useNavigate();
  const location = useLocation();
  const [biz, setBiz] = useState(null);
  const [products, setProducts] = useState([]);
  const [posts, setPosts] = useState([]);
  const [image, setImage] = useState(null);
  const [postImage, setPostImage] = useState(null);
  const [msg, setMsg] = useState('');
  const [postMsg, setPostMsg] = useState('');
  const [photoMsg, setPhotoMsg] = useState('');
  const [galleryFiles, setGalleryFiles] = useState([]);
  const [error, setError] = useState('');

  const load = async () => {
    try {
      const [b, p, feed] = await Promise.all([
        businessService.get(id),
        productService.list(id),
        postService.forBusiness(id),
      ]);
      setBiz(b.data); setProducts(p.data); setPosts(feed.data); setError('');
    } catch (err) { setError(getError(err, 'Could not load this business')); }
  };
  useEffect(() => { load(); }, [id]);
  useEffect(() => {
    if (location.hash === '#photos') {
      document.getElementById('photos')?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [location.hash, biz]);
  if (error) return <p className="error-msg">{error}</p>;
  if (!biz) return <p>Loading...</p>;

  return (
    <>
      <h1>Manage: {biz.name}</h1>
      <form onSubmit={async (e) => {
        e.preventDefault();
        const fd = new FormData(e.target);
        if (image) { fd.set('image', image); }
        try {
          const r = await businessService.update(id, fd);
          setMsg(r.message); setImage(null); load();
        } catch (err) { setMsg(getError(err)); }
      }}>
        <InputField label="Business name" name="name" defaultValue={biz.name} required />
        <label className="field"><span>Category</span>
          <select name="category" defaultValue={biz.category}>
            {CATS.map((c) => <option key={c}>{c}</option>)}
          </select>
        </label>
        <InputField label="Description" name="description" defaultValue={biz.description} />
        <InputField label="Barangay" name="barangay" defaultValue={biz.barangay} />
        <InputField label="Address / landmark" name="address" defaultValue={biz.address} />
        <InputField label="Contact" name="contact" defaultValue={biz.contact} />
        <InputField label="Opening hours" name="opening_hours" defaultValue={biz.opening_hours} />
        <label className="field"><span>Price range</span>
          <select name="price_range" defaultValue={biz.price_range || '₱'}>
            <option value="₱">₱ budget</option><option value="₱₱">₱₱ mid</option>
            <option value="₱₱₱">₱₱₱ premium</option>
          </select>
        </label>
        <label className="field"><span>Photo of your place (max 10 MB)</span>
          <input type="file" accept="image/*" onChange={(e) => setImage(e.target.files[0])} />
        </label>
        <Button>Save changes</Button>
      </form>
      {msg && <p>{msg}</p>}

      <h2 id="photos">Photo gallery — spot, menu and food</h2>
      <form onSubmit={async (e) => {
        e.preventDefault();
        const fd = new FormData();
        galleryFiles.forEach((f) => fd.append('photos', f));
        fd.set('kind', e.target.kind.value);
        fd.set('caption', e.target.caption.value);
        try {
          const r = await businessService.addPhotos(id, fd);
          setPhotoMsg(r.message); setGalleryFiles([]); e.target.reset(); load();
        } catch (err) { setPhotoMsg(getError(err)); }
      }}>
        <label className="field"><span>Photo type</span>
          <select name="kind" defaultValue="spot">
            {PHOTO_KINDS.map(([key, label]) => (
              <option key={key} value={key}>{label}</option>
            ))}
          </select>
        </label>
        <InputField label="Caption (optional)" name="caption" maxLength={120} />
        <label className="field"><span>Photos — choose multiple (max 10 MB each)</span>
          <input type="file" accept="image/*" multiple
            onChange={(e) => setGalleryFiles([...e.target.files])} />
        </label>
        <Button variant="secondary">Upload photos</Button>
      </form>
      {photoMsg && <p>{photoMsg}</p>}
      {PHOTO_KINDS.map(([kind, label]) => {
        const items = (biz.photos || []).filter((p) => p.kind === kind);
        if (!items.length) return null;
        return (
          <div key={kind}>
            <h3>{label} photos</h3>
            <div className="photo-grid">
              {items.map((photo) => (
                <div className="photo-card" key={photo.url}>
                  <img src={imageUrl(photo.url)} alt={photo.caption || label} />
                  {photo.caption && <p>{photo.caption}</p>}
                  <button className="btn btn-secondary btn-sm" onClick={async () => {
                    if (!confirm('Remove this photo?')) return;
                    const index = (biz.photos || []).indexOf(photo);
                    await businessService.removePhoto(id, index);
                    load();
                  }}>Remove</button>
                </div>
              ))}
            </div>
          </div>
        );
      })}

      <p>
        <Link to={`/owner/business/${id}/products/new`}><Button>Add product</Button></Link>{' '}
        <Link to={`/owner/business/${id}/hours`}><Button variant="secondary">Hours</Button></Link>{' '}
        <Link to={`/owner/business/${id}/amenities`}><Button variant="secondary">Details</Button></Link>{' '}
        <Button variant="secondary" onClick={async () => {
          if (!confirm('Delete this business?')) return;
          await businessService.remove(id); nav('/owner');
        }}>Delete spot</Button>
      </p>
      <h2>Products ({products.length}) — update menu & prices</h2>
      <div className="grid">
        {products.map((p) => (
          <ProductCard key={p.id} product={p}
            onEdit={() => nav(`/owner/business/${id}/products/${p.id}/edit`)}
            onDelete={async () => {
              if (!confirm(`Delete ${p.name}?`)) return;
              await productService.remove(p.id); load();
            }} />
        ))}
      </div>
      <h2>Post photos of your place or food 📸</h2>
      <form onSubmit={async (e) => {
        e.preventDefault();
        const fd = new FormData(e.target);
        if (postImage) fd.set('image', postImage);
        try {
          const r = await postService.create(id, fd);
          setPostMsg(r.message); setPostImage(null); e.target.reset(); load();
        } catch (err) { setPostMsg(getError(err)); }
      }}>
        <label className="field"><span>Caption</span>
          <input name="caption" placeholder="New menu item? Promo? Event?" maxLength={500} />
        </label>
        <label className="field"><span>Place or food photo (max 10 MB)</span>
          <input type="file" accept="image/*" onChange={(e) => setPostImage(e.target.files[0])} />
        </label>
        <Button>Publish post</Button>
      </form>
      {postMsg && <p>{postMsg}</p>}
      <h2>Posts ({posts.length})</h2>
      {posts.map((p) => (
        <PostCard key={p.id} post={p} onDelete={async () => {
          if (!confirm('Delete this post?')) return;
          await postService.remove(p.id); load();
        }} />
      ))}
    </>
  );
}
