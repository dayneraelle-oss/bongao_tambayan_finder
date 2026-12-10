import api from '../api/axiosConfig.js';
import { businessProducts, productUrl } from '../constants/apiUrls.js';

export default {
  list: (businessId) => api.get(businessProducts(businessId)).then((r) => r.data),
  get: (productId) => api.get(productUrl(productId)).then((r) => r.data),
  // FormData: name, description, price, is_available, image(file)
  create: (businessId, formData) => api.post(businessProducts(businessId), formData).then((r) => r.data),
  update: (productId, formData) => api.put(productUrl(productId), formData).then((r) => r.data),
  remove: (productId) => api.delete(productUrl(productId)).then((r) => r.data),
};
