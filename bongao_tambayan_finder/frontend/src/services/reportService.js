import api from '../api/axiosConfig.js';
import { API } from '../constants/apiUrls.js';

export default {
  create: (payload) => api.post(API.reports, payload).then((r) => r.data),
};
