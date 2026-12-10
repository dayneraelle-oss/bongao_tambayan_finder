import api from '../api/axiosConfig.js';
import { API } from '../constants/apiUrls.js';

export default {
  register: (payload) => api.post(API.register, payload).then((r) => r.data),
  login: (payload) => api.post(API.login, payload).then((r) => r.data),
  firebaseExchange: (payload) => api.post(API.firebase, payload).then((r) => r.data),
  me: () => api.get(API.me).then((r) => r.data),
  refresh: () => api.post(API.refresh, {}).then((r) => r.data),
  logout: (refreshToken) => api.post(API.logout, { refresh_token: refreshToken }).then((r) => r.data),
  verifyEmail: (token) => api.post(API.verifyEmail, { token }).then((r) => r.data),
  resendVerification: (email) => api.post(API.resendVerification, { email }).then((r) => r.data),
  forgotPassword: (email) => api.post(API.forgotPassword, { email }).then((r) => r.data),
  resetPassword: (token, password) =>
    api.post(API.resetPassword, { token, password }).then((r) => r.data),
};
