export const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '');
export const API = {
  register: '/api/auth/register',
  login: '/api/auth/login',
  firebase: '/api/auth/firebase',
  me: '/api/auth/me',
  refresh: '/api/auth/refresh',
  logout: '/api/auth/logout',
  verifyEmail: '/api/auth/verify-email',
  resendVerification: '/api/auth/resend-verification',
  forgotPassword: '/api/auth/forgot-password',
  resetPassword: '/api/auth/reset-password',
  businesses: '/api/businesses',
  mine: '/api/businesses/mine',
  search: '/api/businesses/search',
  categories: '/api/businesses/categories',
  amenities: '/api/businesses/amenities',
  recommended: '/api/businesses/recommended',
  favorites: '/api/favorites',
  reports: '/api/reports',
  adminStats: '/api/admin/stats',
  adminBusinesses: '/api/admin/businesses',
  adminReviews: '/api/admin/reviews',
  adminPosts: '/api/admin/posts',
  adminComments: '/api/admin/comments',
  adminReports: '/api/admin/reports',
  adminUsers: '/api/admin/users',
  adminBackup: '/api/admin/backup',
};
export const businessUrl = (id) => `/api/businesses/${id}`;
export const businessProducts = (id) => `/api/businesses/${id}/products`;
export const businessReviews = (id) => `/api/businesses/${id}/reviews`;
export const businessFavorite = (id) => `/api/businesses/${id}/favorite`;
export const businessPhotos = (id) => `/api/businesses/${id}/photos`;
export const businessPhoto = (id, index) => `/api/businesses/${id}/photos/${index}`;
export const productUrl = (id) => `/api/products/${id}`;
export const reviewUrl = (id) => `/api/reviews/${id}`;
export const adminBusinessUrl = (id) => `/api/admin/businesses/${id}`;
export const adminReviewUrl = (id) => `/api/admin/reviews/${id}`;
export const adminPostUrl = (id) => `/api/admin/posts/${id}`;
export const adminCommentUrl = (id) => `/api/admin/comments/${id}`;
export const adminReportUrl = (id) => `/api/admin/reports/${id}`;
export const adminUserUrl = (id) => `/api/admin/users/${id}`;
