import api from '../api/axiosConfig.js';
import { API, businessFavorite } from '../constants/apiUrls.js';

export default {
  toggle: (businessId) => api.post(businessFavorite(businessId)).then((r) => r.data),
  mine: () => api.get(API.favorites).then((r) => r.data),
};
