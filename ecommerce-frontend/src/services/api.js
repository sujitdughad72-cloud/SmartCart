import axios from 'axios';
import { API_BASE_URL } from '../config';

const api = axios.create({ baseURL: API_BASE_URL, timeout: 15000 });

let authToken = null;

export function setAuthToken(token) {
  authToken = token;
}

api.interceptors.request.use((config) => {
  const publicAuthEndpoint = [
    '/api/auth/login',
    '/api/auth/register',
    '/api/auth/csrf',
  ].includes(config.url);
  const oauthSessionEndpoint = config.url?.startsWith('/oauth2/');
  if (authToken && !publicAuthEndpoint && !oauthSessionEndpoint) {
    config.headers.Authorization = `Bearer ${authToken}`;
  } else if (config.headers?.Authorization) {
    delete config.headers.Authorization;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && authToken) {
      authToken = null;
      window.dispatchEvent(new Event('smartcart:unauthorized'));
    }
    return Promise.reject(error);
  },
);

export default api;
