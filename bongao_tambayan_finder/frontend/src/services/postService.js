import api from '../api/axiosConfig.js';

export default {
  feed: (params = {}) => api.get('/api/feed', { params }).then((r) => r.data),
  forBusiness: (businessId) => api.get(`/api/businesses/${businessId}/posts`).then((r) => r.data),
  // FormData: caption, image(file) — seller photo update
  create: (businessId, formData) => api.post(`/api/businesses/${businessId}/posts`, formData).then((r) => r.data),
  update: (postId, formData) => api.patch(`/api/posts/${postId}`, formData).then((r) => r.data),
  remove: (postId) => api.delete(`/api/posts/${postId}`).then((r) => r.data),
  toggleLike: (postId) => api.post(`/api/posts/${postId}/like`).then((r) => r.data),
  comments: (postId) => api.get(`/api/posts/${postId}/comments`).then((r) => r.data),
  addComment: (postId, text) => api.post(`/api/posts/${postId}/comments`, { text }).then((r) => r.data),
  deleteComment: (commentId) => api.delete(`/api/post-comments/${commentId}`).then((r) => r.data),
};
