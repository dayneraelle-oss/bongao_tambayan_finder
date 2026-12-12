import api from '../api/axiosConfig.js';
import { API } from '../constants/apiUrls.js';

export default {
  list: (signal) => api.get(API.notifications, { signal }).then((r) => r.data.data),
  unreadCount: (signal) => api.get(`${API.notifications}/unread-count`, { signal }).then((r) => r.data.data.count),
  markRead: (id) => api.post(`${API.notifications}/${id}/read`),
  markAllRead: () => api.post(`${API.notifications}/read-all`),
};
