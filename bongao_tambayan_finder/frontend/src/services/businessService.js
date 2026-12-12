import api from '../api/axiosConfig.js';
import { API, businessUrl, businessPhotos, businessPhoto } from '../constants/apiUrls.js';

export default {
  list: (params = {}) => api.get(API.businesses, { params }).then((r) => r.data),
  search: (params = {}) => api.get(API.search, { params }).then((r) => r.data),
  get: (id) => api.get(businessUrl(id)).then((r) => r.data),
  mine: () => api.get(API.mine).then((r) => r.data),
  // Pass FormData (with optional `image` file) to upload photos + location fields
  // name, category, description, barangay, address, contact, opening_hours,
  // price_range, latitude, longitude, image
  create: (formData) => api.post(API.businesses, formData).then((r) => r.data),
  update: (id, formData) => api.put(businessUrl(id), formData).then((r) => r.data),
  addPhotos: (id, formData) => api.post(businessPhotos(id), formData).then((r) => r.data),
  updatePhoto: (id, index, url, formData) => api.patch(businessPhoto(id, index), formData,
    { params: { expected_url: url } }).then((r) => r.data),
  removePhoto: (id, index, url) => api.delete(businessPhoto(id, index),
    { params: { expected_url: url } }).then((r) => r.data),
  remove: (id) => api.delete(businessUrl(id)).then((r) => r.data),
  categories: () => api.get(API.categories).then((r) => r.data),
  recommended: (userId) => api.get(API.recommended, { params: userId ? { user_id: userId } : {} }).then((r) => r.data),
  related: (id) => api.get(`${businessUrl(id)}/related`).then((r) => r.data),
};
