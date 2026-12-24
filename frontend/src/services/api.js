import axios from 'axios';
import { isUnreachable, reportFailure } from './apiStatus';

// In production, we route through Vercel's reverse proxy (/api) on the same origin.
// In development, the Vite proxy forwards /api to the live backend (see vite.config.js).
// This guarantees same-origin 1st-party cookies without 3rd-party blocking or tokens in localStorage.
const apiBaseUrl = '/api';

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

export const authAPI = {
  sendOTP: (phone) => api.post('/auth/send-otp', { phone }),
  register: (data) => api.post('/auth/register', data),
  login: (data) => api.post('/auth/login', data),
  forceLogoutAndLogin: (data) => api.post('/auth/sessions/force-logout-and-login', data),
  getActiveSessions: () => api.get('/auth/sessions'),
  revokeSession: (sessionId) => api.delete(`/auth/sessions/${sessionId}`),
  forgotPasswordSendOTP: (phone) => api.post('/auth/forgot-password/send-otp', { phone }),
  resetPassword: (data) => api.post('/auth/forgot-password/reset', data),
  changePassword: (data) => api.put('/auth/change-password', data),
  refreshToken: (config = {}) => api.post('/auth/refresh', {}, config),
  logout: () => api.post('/auth/logout'),
  getMe: (config = {}) => api.get('/auth/me', config),
};

export const superAdminAPI = {
  getStats: () => api.get('/super-admin/stats'),
  getAdmins: () => api.get('/super-admin/admins'),
  createAdmin: (data) => api.post('/super-admin/admins/create', data),
  toggleAdmin: (id) => api.put(`/super-admin/admins/${id}/toggle`),
  deleteAdmin: (id) => api.delete(`/super-admin/admins/${id}`),
  getUsers: (params) => api.get('/super-admin/users', { params }),
  toggleUser: (id) => api.put(`/super-admin/users/${id}/toggle`),
  getAuditLogs: () => api.get('/super-admin/audit-logs'),
};

export const adminAPI = {
  getStats: () => api.get('/admin/stats'),
  getUsers: (params) => api.get('/admin/users', { params }),
  toggleUser: (id) => api.put(`/admin/users/${id}/toggle`),
};

export const notesAPI = {
  getAll: (params) => api.get('/notes', { params }),
  create: (data) => api.post('/notes', data),
  update: (id, data) => api.put(`/notes/${id}`, data),
  delete: (id) => api.delete(`/notes/${id}`),
};

export const interviewAPI = {
  getAll: (params) => api.get('/interview', { params }),
  create: (data) => api.post('/interview', data),
  update: (id, data) => api.put(`/interview/${id}`, data),
  delete: (id) => api.delete(`/interview/${id}`),
};

export const portfolioAPI = {
  getPublic: () => api.get('/portfolio/public'),
  get: () => api.get('/portfolio'),
  save: (config) => api.put('/portfolio', { config }),
};

export const resumeAPI = {
  getPublic: () => api.get('/resume/public'),
  get: () => api.get('/resume'),
  save: (data) => api.put('/resume', { data }),
};

export const learningAPI = {
  getAll: () => api.get('/learning'),
  create: (data) => api.post('/learning', data),
  update: (id, data) => api.put(`/learning/${id}`, data),
  delete: (id) => api.delete(`/learning/${id}`),
};

export const todoAPI = {
  getAll: () => api.get('/todos'),
  create: (data) => api.post('/todos', data),
  update: (id, data) => api.put(`/todos/${id}`, data),
  delete: (id) => api.delete(`/todos/${id}`),
};

export const bookmarkAPI = {
  getAll: () => api.get('/bookmarks'),
  create: (data) => api.post('/bookmarks', data),
  update: (id, data) => api.put(`/bookmarks/${id}`, data),
  delete: (id) => api.delete(`/bookmarks/${id}`),
};

export const projectAPI = {
  getAll: () => api.get('/projects'),
  create: (data) => api.post('/projects', data),
  update: (id, data) => api.put(`/projects/${id}`, data),
  delete: (id) => api.delete(`/projects/${id}`),
};

export const contactAPI = {
  // Sending the email can be slow, more so when the server has to wake up first
  send: (data) => api.post('/contact', data, { timeout: 45000 }),
};

export const notificationAPI = {
  getAll: (params) => api.get('/notifications', { params }),
  getUnreadCount: (params) => api.get('/notifications/unread-count', { params }),
  markRead: (id) => api.put(`/notifications/${id}/read`),
  markAllRead: () => api.put('/notifications/read-all'),
  dismiss: (id) => api.delete(`/notifications/${id}`),
  registerPushToken: (data) => api.post('/notifications/push-token', data),
  unregisterPushToken: (data) => api.delete('/notifications/push-token', { data }),
  getSettings: () => api.get('/notifications/settings'),
  updateSettings: (data) => api.put('/notifications/settings', data),
  sendTest: (data) => api.post('/notifications/test', data),
};

export const chatAPI = {
  status: () => api.get('/chat/status'),
  // Returns a raw fetch Response with streaming body — not axios
  stream: (messages) => {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 45000); // no answer at all: stop the typing dots
    return fetch(`${apiBaseUrl}/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ messages }),
      signal: ctrl.signal,
    }).finally(() => clearTimeout(t));
  },
};

export default api;
