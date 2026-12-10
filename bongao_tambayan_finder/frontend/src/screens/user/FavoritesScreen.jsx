import { useEffect, useState } from 'react';
import { Navigate } from 'react-router-dom';
import favoriteService from '../../services/favoriteService.js';
import BusinessCard from '../../components/business/BusinessCard.jsx';
import LoadingSpinner from '../../components/common/LoadingSpinner.jsx';
import useAuth from '../../hooks/useAuth.js';
import { getError } from '../../utils/helpers.js';

export default function FavoritesScreen() {
  const { user } = useAuth();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) { setLoading(false); return; }
    favoriteService.mine()
      .then((r) => setItems(r.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [user]);

  const remove = async (fav) => {
    try {
      await favoriteService.toggle(fav.business_id);
      setItems((list) => list.filter((f) => f.id !== fav.id));
    } catch (e) { alert(getError(e)); }
  };

  if (!user) return <Navigate to="/auth/login" replace />;
  if (loading) return <LoadingSpinner />;

  return (
    <>
      <h1>My saved spots</h1>
      <div className="grid">
        {items.map((f) => f.business && (
          <div key={f.id}>
            <BusinessCard business={f.business} />
            <button className="btn btn-secondary btn-sm" onClick={() => remove(f)}>
              Remove
            </button>
          </div>
        ))}
      </div>
      {!items.length && <p>Nothing saved yet.</p>}
    </>
  );
}
