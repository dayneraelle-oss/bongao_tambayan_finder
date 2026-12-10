import api from '../api/axiosConfig.js';
import { businessReviews, reviewUrl } from '../constants/apiUrls.js';

export default {
  list: (businessId) => api.get(businessReviews(businessId)).then((r) => r.data),
  upsert: (businessId, { rating, comment }) =>
    api.post(businessReviews(businessId), { rating, comment }).then((r) => r.data),
  remove: (reviewId) => api.delete(reviewUrl(reviewId)).then((r) => r.data),
};
