import axios from 'axios';
import {
  getAccessToken,
  getRefreshToken,
  notifySessionRefreshed,
  notifySessionUnauthorized,
} from '@/shared/auth/authSession';
import { normalizeApiError } from '@/shared/api/errorNormalizer';

export const EMPLOYEE_API_BASE_URL =
  import.meta.env.VITE_EMPLOYEE_API_URL || 'https://empo-api.onrender.com';
export const MEDIA_API_BASE_URL =
  import.meta.env.VITE_MEDIA_API_URL || 'https://empo-api.onrender.com';

let refreshPromise = null;
let isLoggingOut = false;

function handleUnauthorizedOnce() {
  if (isLoggingOut) return;
  isLoggingOut = true;
  notifySessionUnauthorized();
  window.setTimeout(() => {
    isLoggingOut = false;
  }, 1500);
}

async function refreshAccessTokenSingleFlight() {
  if (refreshPromise) return refreshPromise;

  const refreshToken = getRefreshToken();
  if (!refreshToken) {
    handleUnauthorizedOnce();
    throw new Error('No refresh token available.');
  }

  refreshPromise = axios
    .post(
      `${EMPLOYEE_API_BASE_URL}/api/auth/refresh-token`,
      { refreshToken },
      { headers: { 'Content-Type': 'application/json' }, timeout: 15000 }
    )
    .then(({ data }) => {
      notifySessionRefreshed(data);
      return data.accessToken;
    })
    .catch((err) => {
      handleUnauthorizedOnce();
      throw err;
    })
    .finally(() => {
      refreshPromise = null;
    });

  return refreshPromise;
}

function shouldSkipRefresh(requestConfig) {
  const url = requestConfig?.url || '';
  return (
    requestConfig?._retry ||
    url.includes('/api/auth/login') ||
    url.includes('/api/auth/refresh-token') ||
    url.includes('/api/auth/forgot-password') ||
    url.includes('/api/tenant/register')
  );
}

export function createHttpClient(baseURL) {
  const client = axios.create({
    baseURL,
    timeout: 30000,
    headers: { 'Content-Type': 'application/json' },
  });

  client.interceptors.request.use((config) => {
    const token = getAccessToken();
    if (token) {
      config.headers = config.headers || {};
      config.headers.Authorization = `Bearer ${token}`;
    }

    if (config.data instanceof FormData && config.headers) {
      delete config.headers['Content-Type'];
    }

    return config;
  });

  client.interceptors.response.use(
    (response) => response,
    async (error) => {
      const status = error?.response?.status;
      const originalRequest = error?.config;

      if (status === 401 && originalRequest && !shouldSkipRefresh(originalRequest)) {
        originalRequest._retry = true;
        try {
          const nextAccessToken = await refreshAccessTokenSingleFlight();
          originalRequest.headers = originalRequest.headers || {};
          originalRequest.headers.Authorization = `Bearer ${nextAccessToken}`;
          return client(originalRequest);
        } catch (refreshErr) {
          return Promise.reject(normalizeApiError(refreshErr));
        }
      }

      return Promise.reject(normalizeApiError(error));
    }
  );

  return client;
}
