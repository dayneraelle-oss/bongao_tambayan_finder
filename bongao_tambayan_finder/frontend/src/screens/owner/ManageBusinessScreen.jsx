import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import businessService from '../../services/businessService.js';
import productService from '../../services/productService.js';
import postService from '../../services/postService.js';
import ProductCard from '../../components/business/ProductCard.jsx';
import PostCard from '../../components/business/PostCard.jsx';
import Button from '../../components/common/Button.jsx';
import InputField from '../../components/common/InputField.jsx';
import useAuth from '../../hooks/useAuth.js';
import { getError, imageUrl } from '../../utils/helpers.js';

const CATS = ['cafe', 'restaurant', 'carinderia', 'milk-tea', 'bakeshop',
  'beach', 'park', 'viewpoint', 'market', 'other'];
const PHOTO_KINDS = [['spot', 'Spot / place'], ['menu', 'Menu'], ['food', 'Food']];

export default function ManageBusinessScreen() {
  const { id } = useParams();
  return <ManageBusiness key={id} id={id} />;
}

function ManageBusiness({ id }) {
  const nav = useNavigate();
  const location = useLocation();
  const { user } = useAuth();
  const [biz, setBiz] = useState(null);
  const [products, setProducts] = useState([]);
  const [posts, setPosts] = useState([]);
  const [publishedPost, setPublishedPost] = useState(null);
  const [msg, setMsg] = useState('');
  const [postMsg, setPostMsg] = useState('');
  const [photoMsg, setPhotoMsg] = useState('');
  const [galleryFiles, setGalleryFiles] = useState([]);
  const [editingPhoto, setEditingPhoto] = useState(null);
  const [editingPost, setEditingPost] = useState(null);
  const [galleryBusy, setGalleryBusy] = useState(false);
  const [postBusy, setPostBusy] = useState(false);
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
    if (location.hash === '#photos' || location.hash === '#publish-photo') {
      document.getElementById(location.hash.slice(1))?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [location.hash, Boolean(biz)]);
  if (error) return <p className="error-msg">{error}</p>;
  if (!biz) return <p>Loading...</p>;

  const changePhoto = async (photo, formData) => {
    setGalleryBusy(true);
    setPhotoMsg('');
    try {
      const index = biz.photos.indexOf(photo);
      const r = formData
        ? await businessService.updatePhoto(id, index, photo.url, formData)
        : await businessService.removePhoto(id, index, photo.url);
      setBiz((current) => ({ ...current, photos: r.data.photos }));
      setEditingPhoto(null);
      setPhotoMsg(r.message);
    } catch (err) {
      setPhotoMsg(getError(err));
      if (err?.response?.status === 409 || err?.response?.status === 404) load();
    } finally { setGalleryBusy(false); }
  };

  const changePost = async (post, formData) => {
    setPostBusy(true);
    setPostMsg('');
    try {
      const r = formData ? await postService.update(post.id, formData) : await postService.remove(post.id);
      setPosts((items) => formData
        ? items.map((p) => p.id === post.id ? r.data : p)
        : items.filter((p) => p.id !== post.id));
      setEditingPost(null);
      if (!formData) setPublishedPost((current) => current === post.id ? null : current);
      setPostMsg(r.message);
    } catch (err) { setPostMsg(getError(err)); }
    finally { setPostBusy(false); }
  };

  return (
    <>
      <h1>Manage: {biz.name}</h1>
      <form onSubmit={async (e) => {
        e.preventDefault();
        const form = e.currentTarget;
        const fd = new FormData(form);
        try {
          const r = await businessService.update(id, fd);
          form.elements.image.value = '';
          setMsg(r.message); load();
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
        <InputField label="Hours note (optional)" name="opening_hours" defaultValue={biz.opening_hours} />
        <label className="field"><span>Price range</span>
          <select name="price_range" defaultValue={biz.price_range || '₱'}>
            <option value="₱">₱ budget</option><option value="₱₱">₱₱ mid</option>
            <option value="₱₱₱">₱₱₱ premium</option>
          </select>
        </label>
        {biz.image && <img className="hero-img" src={imageUrl(biz.image)} alt="Current cover photo" />}
        <label className="field"><span>{biz.image ? 'Replace cover photo' : 'Add cover photo'} (max 10 MB)</span>
          <input name="image" type="file" accept="image/*" />
        </label>
        <Button>Save changes</Button>
      </form>
      {biz.image && <button type="button" className="btn secondary btn-sm" onClick={async () => {
        if (!confirm('Remove the cover photo?')) return;
        try {
          const r = await businessService.update(id, { remove_image: true });
          setBiz((current) => ({ ...current, image: r.data.image }));
          setMsg('Cover photo removed.');
        } catch (err) { setMsg(getError(err)); }
      }}>Remove cover photo</button>}
      {msg && <p>{msg}</p>}

      <h2 id="photos">Photo gallery — spot, menu and food</h2>
      <form onSubmit={async (e) => {
        e.preventDefault();
        const fd = new FormData();
        galleryFiles.forEach((f) => fd.append('photos', f));
        fd.set('kind', e.target.kind.value);
        fd.set('caption', e.target.caption.value);
        const form = e.currentTarget;
        setGalleryBusy(true);
        try {
          const r = await businessService.addPhotos(id, fd);
          setPhotoMsg(r.message); setGalleryFiles([]); form.reset();
          setBiz((current) => ({ ...current, photos: r.data.photos }));
        } catch (err) { setPhotoMsg(getError(err)); }
        finally { setGalleryBusy(false); }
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
        <Button variant="secondary" disabled={galleryBusy}>Upload photos</Button>
      </form>
      {photoMsg && <p role="status">{photoMsg}</p>}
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
                  {editingPhoto === photo.url ? (
                    <form onSubmit={(e) => {
                      e.preventDefault();
                      changePhoto(photo, new FormData(e.currentTarget));
                    }}>
                      <label className="field"><span>Photo type</span>
                        <select name="kind" defaultValue={photo.kind}>
                          {PHOTO_KINDS.map(([key, text]) => <option key={key} value={key}>{text}</option>)}
                        </select>
                      </label>
                      <InputField label="Caption" name="caption" defaultValue={photo.caption} maxLength={120} />
                      <label className="field"><span>Replacement photo (optional)</span>
                        <input name="image" type="file" accept="image/*" />
                      </label>
                      <button className="btn btn-sm" disabled={galleryBusy}>Save photo</button>{' '}
                      <button type="button" className="btn secondary btn-sm" disabled={galleryBusy}
                        onClick={() => setEditingPhoto(null)}>Cancel</button>
                    </form>
                  ) : <>
                    <button type="button" className="btn secondary btn-sm" disabled={galleryBusy}
                      onClick={() => setEditingPhoto(photo.url)}>Edit photo</button>{' '}
                    <button type="button" className="btn secondary btn-sm" disabled={galleryBusy}
                      onClick={() => { if (confirm('Remove this photo?')) changePhoto(photo); }}>Remove</button>
                  </>}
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
      <h2 id="publish-photo">Post photos of your place or food 📸</h2>
      <p className="muted">{biz.is_approved
        ? 'Published posts appear on your public listing and in Latest from sellers on the home page.'
        : 'You can add a post now. Visitors will see it once your listing is approved.'}</p>
      <form onSubmit={async (e) => {
        e.preventDefault();
        const form = e.currentTarget;
        const fd = new FormData(form);
        setPostMsg('');
        setPublishedPost(null);
        if (fd.get('image')?.size > 10 * 1024 * 1024) {
          setPostMsg('Choose a photo no larger than 10 MB.');
          return;
        }
        setPostBusy(true);
        try {
          const r = await postService.create(id, fd);
          setPostMsg(r.message); setPublishedPost(r.data.id); form.reset();
          setPosts((items) => [r.data, ...items]);
        } catch (err) { setPostMsg(getError(err)); }
        finally { setPostBusy(false); }
      }}>
        <label className="field"><span>Caption</span>
          <input name="caption" placeholder="New menu item? Promo? Event?" maxLength={500} />
        </label>
        <label className="field"><span>Place or food photo (max 10 MB)</span>
          <input name="image" type="file" accept=".jpg,.jpeg,.png,.webp,.gif" />
          <small>JPG, PNG, WebP or GIF.</small>
        </label>
        <Button disabled={postBusy}>{postBusy ? 'Publishing…' : biz.is_approved ? 'Publish post' : 'Save post'}</Button>
      </form>
      {postMsg && <p role="status">{postMsg}</p>}
      {publishedPost && biz.is_approved && (
        <Link to={`/business/${id}#post-${publishedPost}`}>View published post</Link>
      )}
      <h2>Posts ({posts.length})</h2>
      {posts.map((p) => (
        <div key={p.id}>
          <PostCard post={p} readOnly={!biz.is_approved} />
          {(user?.id === p.user_id || user?.role === 'admin') && (editingPost === p.id ? (
            <form onSubmit={(e) => {
              e.preventDefault();
              changePost(p, new FormData(e.currentTarget));
            }}>
              <InputField label="Caption" name="caption" defaultValue={p.caption} maxLength={500} />
              <label className="field"><span>New photo (optional)</span>
                <input name="image" type="file" accept="image/*" />
              </label>
              {p.image && <label className="check-field">
                <input type="checkbox" name="remove_image" value="1" /> Remove current photo
              </label>}
              <button className="btn btn-sm" disabled={postBusy}>Save post</button>{' '}
              <button type="button" className="btn secondary btn-sm" disabled={postBusy}
                onClick={() => setEditingPost(null)}>Cancel</button>
            </form>
          ) : <>
            <button type="button" className="btn secondary btn-sm" disabled={postBusy}
              onClick={() => setEditingPost(p.id)}>Edit post</button>{' '}
            <button type="button" className="btn secondary btn-sm" disabled={postBusy}
              onClick={() => { if (confirm('Delete this post?')) changePost(p); }}>Delete post</button>
          </>)}
        </div>
      ))}
    </>
  );
}
