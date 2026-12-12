import api from '../api/axiosConfig.js';
import {
  API,
  adminBusinessUrl,
  adminCommentUrl,
  adminPostUrl,
  adminReportUrl,
  adminReviewUrl,
  adminUserUrl,
} from '../constants/apiUrls.js';

export default {
  stats: () => api.get(API.adminStats).then((r) => r.data),
  businesses: (status = 'all') =>
    api.get(API.adminBusinesses, { params: { status } }).then((r) => r.data),
  updateBusiness: (id, payload) =>
    api.put(adminBusinessUrl(id), payload).then((r) => r.data),
  reviews: () => api.get(API.adminReviews).then((r) => r.data),
  deleteReview: (id) => api.delete(adminReviewUrl(id)).then((r) => r.data),
  posts: () => api.get(API.adminPosts).then((r) => r.data),
  deletePost: (id) => api.delete(adminPostUrl(id)).then((r) => r.data),
  comments: () => api.get(API.adminComments).then((r) => r.data),
  deleteComment: (id) => api.delete(adminCommentUrl(id)).then((r) => r.data),
  reports: (status = 'open') =>
    api.get(API.adminReports, { params: { status } }).then((r) => r.data),
  resolveReport: (id, status, note) =>
    api.put(adminReportUrl(id), { status, note }).then((r) => r.data),
  bulkReports: (ids, status, note) =>
    api.post(`${API.adminReports}/bulk`, { ids, status, note }).then((r) => r.data),
  users: () => api.get(API.adminUsers).then((r) => r.data),
  updateUser: (id, role) =>
    api.put(adminUserUrl(id), { role }).then((r) => r.data),
  downloadBackup: () =>
    api.get(API.adminBackup, { responseType: 'blob' }).then((r) => r.data),
};
