export const peso = (n) => `₱${Number(n ?? 0).toLocaleString()}`;
export const imageUrl = (rel) => (rel ? `/${rel}` : '');
export const stars = (avg) => '★'.repeat(Math.round(Number(avg) || 0)) || '☆';
export const getError = (e, fallback = 'Something went wrong') =>
  e?.response?.data?.message || e?.message || fallback;
