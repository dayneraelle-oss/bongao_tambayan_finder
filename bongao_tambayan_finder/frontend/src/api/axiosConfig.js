import axios from 'axios';
import { API, API_BASE_URL } from '../constants/apiUrls.js';
import { appPath } from '../utils/appBase.js';

const api = axios.create({ baseURL: API_BASE_URL });

const NO_REFRESH = [
  API.login, API.register, API.refresh, API.verifyEmail,
  API.resendVerification, API.forgotPassword, API.resetPassword,
];
let refreshPromise = null;

function refreshAccessToken() {
  if (!refreshPromise) {
    const refreshToken = localStorage.getItem('tf_refresh');
    if (!refreshToken) return Promise.reject(new Error('No refresh token'));
    refreshPromise = axios.post(API_BASE_URL + API.refresh, {}, {
      headers: { Authorization: `Bearer ${refreshToken}` },
    }).then((r) => {
      const token = r.data?.data?.token;
      if (!token) throw new Error('Refresh failed');
      localStorage.setItem('tf_token', token);
      return token;
    }).finally(() => { refreshPromise = null; });
  }
  return refreshPromise;
}

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('tf_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  if (config.data instanceof FormData) delete config.headers['Content-Type'];
  else config.headers['Content-Type'] = config.headers['Content-Type'] || 'application/json';
  return config;
});

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const original = error.config;
    const url = original?.url || '';
    const canRefresh = error.response?.status === 401 && original &&
      !original._retry && !NO_REFRESH.some((path) => url.includes(path));
    if (!canRefresh) return Promise.reject(error);

    original._retry = true;
    try {
      const token = await refreshAccessToken();
      original.headers.Authorization = `Bearer ${token}`;
      return api(original);
    } catch {
      localStorage.removeItem('tf_token');
      localStorage.removeItem('tf_refresh');
      localStorage.removeItem('tf_user');
      if (!window.location.pathname.includes('/auth/login')) {
        window.location.assign(appPath('/auth/login'));
      }
      return Promise.reject(error);
    }
  },
);

export default api;
