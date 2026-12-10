import { useCallback, useEffect, useState } from 'react';
import businessService from '../services/businessService.js';

export default function useBusinesses(params = {}) {
  const [items, setItems] = useState([]);
  const [meta, setMeta] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true); setError('');
    try {
      const res = await businessService.search(params);
      setItems(res.data.items); setMeta(res.data.meta);
    } catch (e) {
      setError(e?.response?.data?.message || 'Failed to load businesses');
    } finally { setLoading(false); }
  }, [JSON.stringify(params)]);

  useEffect(() => { load(); }, [load]);
  return { items, meta, loading, error, reload: load };
}
