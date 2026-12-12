import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import businessService from '../../services/businessService.js';
import BusinessCard from '../../components/business/BusinessCard.jsx';
import SearchBar from '../../components/common/SearchBar.jsx';
import LoadingSpinner from '../../components/common/LoadingSpinner.jsx';
import Pagination from '../../components/common/Pagination.jsx';
import { getError } from '../../utils/helpers.js';

export default function SearchScreen() {
  const [params] = useSearchParams();
  return <SearchResults key={params.toString()} params={params} />;
}

function SearchResults({ params }) {
  const initial = {
    q: params.get('q') || '',
    category: params.get('category') || '',
    barangay: params.get('barangay') || '',
    amenities: params.get('amenities') || '',
    min_rating: params.get('min_rating') || '',
    price_range: params.get('price_range') || '',
    sort_by: params.get('sort_by') || '',
    verified_only: params.get('verified_only') || '',
    open_now: params.get('open_now') || '',
  };
  const [filters, setFilters] = useState(initial);
  const [page, setPage] = useState(1);
  const [attempt, setAttempt] = useState(0);
  const [cats, setCats] = useState([]);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    businessService.categories().then((r) => setCats(r.data.categories)).catch(() => {});
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true); setError('');
    businessService.search({ ...filters, page })
      .then((r) => { if (active) setResult(r.data); })
      .catch((e) => { if (active) setError(getError(e, 'Search failed')); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [filters, page, attempt]);

  const run = (p) => {
    setFilters(p);
    setPage(1);
  };

  return (
    <>
      <h1>Search tambayan spots</h1>
      <SearchBar initial={initial} categories={cats} onSearch={run} />
      {loading ? <LoadingSpinner /> : error ? (
        <><p role="alert" className="error-msg">{error}</p>
          <button type="button" className="btn secondary" onClick={() => setAttempt((n) => n + 1)}>Retry</button></>
      ) : result && (
        <>
          <p className="result-count" role="status">{result.meta.total} spot{result.meta.total === 1 ? '' : 's'} found</p>
          {result.items.length
            ? <div className="grid">{result.items.map((b) => <BusinessCard key={b.id} business={b} />)}</div>
            : <p>{result.meta.total ? 'No spots on this page.' : 'No spots found. Try changing or removing a filter.'}</p>}
          <Pagination meta={result.meta} onPage={setPage} />
        </>
      )}
    </>
  );
}
