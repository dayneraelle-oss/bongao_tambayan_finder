import { API_BASE_URL } from '../constants/apiUrls.js';

export const peso = (n) => `₱${Number(n ?? 0).toLocaleString()}`;
export const imageUrl = (rel) => (rel ? `${API_BASE_URL}/${rel.replace(/^\/+/, '')}` : '');
export const stars = (avg) => '★'.repeat(Math.round(Number(avg) || 0)) || '☆';
export const getError = (e, fallback = 'Something went wrong') =>
  e?.response?.data?.message || e?.message || fallback;
