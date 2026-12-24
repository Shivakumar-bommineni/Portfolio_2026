// The axios client used by every API call: login refresh, session expiry and outage detection.
// The list of endpoints is in api.js.
import axios from 'axios';
import { isUnreachable, reportFailure } from './apiStatus';

// In production, we route through Vercel's reverse proxy (/api) on the same origin.
// In development, the Vite proxy forwards /api to the live backend (see vite.config.js).
// This guarantees same-origin 1st-party cookies without 3rd-party blocking or tokens in localStorage.
export const apiBaseUrl = '/api';

export const BACKEND_URL = import.meta.env.PROD
  ? ''
  : (import.meta.env.VITE_API_URL || 'https://portfolio-2026-arz2.onrender.com').replace(/\/+$/, '');

const api = axios.create({
  baseURL: apiBaseUrl,
  withCredentials: true,
  timeout: 15000,
  headers: { 'Content-Type': 'application/json' },
});

// Attach Bearer token only if an explicit non-sentinel token is present.
// In HttpOnly mode (Client Portal architecture), credentials automatically ride on withCredentials.
api.interceptors.request.use((config) => {
  try {
    const raw = localStorage.getItem('shiv_auth_user');
    if (raw) {
      const user = JSON.parse(raw);
      const token = user?.accessToken || user?.token;
      if (token && token !== 'httponly-session' && !config.headers.Authorization) {
        config.headers.Authorization = `Bearer ${token}`;
      }
    }
  } catch (e) {
    // ignore
  }
  return config;
});

/** The server itself refused the session (as opposed to being down, busy or rate limiting). */
export const isSessionRejected = (err) => !isUnreachable(err) && [401, 403].includes(err?.response?.status);

let isRefreshing = false;
let failedQueue = [];

const processQueue = (error, token = null) => {
  failedQueue.forEach((p) => (error ? p.reject(error) : p.resolve(token)));
  failedQueue = [];
};

api.interceptors.response.use(
  (res) => {
    // A web page instead of JSON means a proxy or host answered, not our API. Never treat it as (empty) data.
    if (typeof res.data === 'string' && /^\s*</.test(res.data)) {
      const err = Object.assign(new Error('The server sent a web page instead of data'), { config: res.config, isHtml: true });
      reportFailure(err);
      return Promise.reject(err);
    }
    return res;
  },
  async (error) => {
    reportFailure(error);
    const original = error.config;
    const errCode = error.response?.data?.code || error.response?.data?.error;

    // suppressAuthExpiry: a probe call during bootstrap or initial load
    // should not trigger force logout or session expired modals
    if (original?.suppressAuthExpiry) {
      return Promise.reject(error);
    }

    // Check for explicit session revocation by MDM limit displacement
    if (error.response?.status === 401 && errCode === 'SESSION-REVOKED') {
      window.dispatchEvent(
        new CustomEvent('app:force-logout', {
          detail: {
            reason: error.response?.data?.message || 'Your session was terminated because another device logged in.',
          },
        })
      );
      return Promise.reject(error);
    }

    // Auth-excluded endpoints (don't attempt refresh loop on login/logout/refresh itself)
    const url = original?.url || '';
    const isAuthExclude = url.includes('/auth/login') || url.includes('/auth/logout') || url.includes('/auth/refresh');

    if (error.response?.status === 401 && !original._retry && !isAuthExclude) {
      if (isRefreshing) {
        return new Promise((resolve, reject) =>
          failedQueue.push({ resolve, reject })
        )
          .then((token) => {
            if (token) original.headers.Authorization = `Bearer ${token}`;
            return api(original);
          })
          .catch((e) => Promise.reject(e));
      }

      original._retry = true;
      isRefreshing = true;

      try {
        // 1st-party HttpOnly refresh cookie is automatically transmitted via withCredentials: true
        const res = await api.post('/auth/refresh');
        const newToken = res.data?.user?.accessToken;

        if (res.data?.user) {
          const { accessToken, token: t, refreshToken, ...safeUser } = res.data.user;
          const existingRaw = localStorage.getItem('shiv_auth_user');
          const existing = existingRaw ? JSON.parse(existingRaw) : {};
          const merged = { ...existing, ...safeUser };
          localStorage.setItem('shiv_auth_user', JSON.stringify(merged));
        }

        if (newToken && !original.headers.Authorization) {
          original.headers.Authorization = `Bearer ${newToken}`;
        }

        processQueue(null, newToken);
        return api(original);
      } catch (e) {
        processQueue(e, null);
        // Only a real "no" from the server ends the session. If it is down, stay logged in.
        if (isSessionRejected(e)) {
          window.dispatchEvent(
            new CustomEvent('app:force-logout', {
              detail: {
                reason: 'Session expired. Please log in again.',
              },
            })
          );
        }
        return Promise.reject(e);
      } finally {
        isRefreshing = false;
      }
    }

    return Promise.reject(error);
  }
);

export default api;
