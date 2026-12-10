import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import businessService from '../../services/businessService.js';
import BusinessCard from '../../components/business/BusinessCard.jsx';
import SearchBar from '../../components/common/SearchBar.jsx';
import LoadingSpinner from '../../components/common/LoadingSpinner.jsx';
import { getError } from '../../utils/helpers.js';

export default function SearchScreen() {
  const [params] = useSearchParams();
  const key = params.toString();
  const initial = {
    q: params.get('q') || '',
    category: params.get('category') || '',
    barangay: params.get('barangay') || '',
    amenities: params.get('amenities') || '',
    min_rating: params.get('min_rating') || '',
    price_range: params.get('price_range') || '',
    sort_by: params.get('sort_by') || '',
    verified_only: params.get('verified_only') || '',
  };
  const [cats, setCats] = useState([]);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    businessService.categories().then((r) => setCats(r.data.categories)).catch(() => {});
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true); setError('');
    businessService.search(initial)
      .then((r) => { if (active) setItems(r.data.items); })
      .catch((e) => { if (active) setError(getError(e, 'Search failed')); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [key]);

  const run = async (p) => {
    setLoading(true); setError('');
    try { setItems((await businessService.search(p)).data.items); }
    catch (e) { setError(getError(e, 'Search failed')); }
    finally { setLoading(false); }
  };

  return (
    <>
      <h1>Search tambayan spots</h1>
      <SearchBar key={key} initial={initial} categories={cats} onSearch={run} />
      {error && <p className="error-msg">{error}</p>}
      {loading ? <LoadingSpinner /> : (
        <>
          <p className="result-count">{items.length} spot{items.length === 1 ? '' : 's'} found</p>
          {items.length
            ? <div className="grid">{items.map((b) => <BusinessCard key={b.id} business={b} />)}</div>
            : !error && <p>No spots found. Try another category, amenity, or barangay.</p>}
        </>
      )}
    </>
  );
}
