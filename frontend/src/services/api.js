// Every backend endpoint the site uses, grouped by feature.
// Request handling (login refresh, errors) is in httpClient.js.
import api, { apiBaseUrl } from './httpClient';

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
  twoStep: () => api.get('/auth/two-step'),
  twoStepSetup: (password) => api.post('/auth/two-step/setup', { password }),
  twoStepEnable: (code) => api.post('/auth/two-step/enable', { code }),
  twoStepDisable: (password, code) => api.post('/auth/two-step/disable', { password, code }),
  twoStepNewCodes: (password, code) => api.post('/auth/two-step/recovery-codes', { password, code }),
  logout: () => api.post('/auth/logout'),
  getMe: (config = {}) => api.get('/auth/me', config),
};

// Both can be slow: the whole workspace travels in one file
export const backupAPI = {
  status: () => api.get('/backup/status'),
  download: () => api.get('/backup', { timeout: 90000 }),
  restore: (backup) => api.post('/backup/restore', { backup }, { timeout: 120000 }),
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

/** The five calls of a simple list. */
const listAPI = (path) => ({
  getAll: () => api.get(path),
  get: (id) => api.get(`${path}/${id}`),
  create: (data) => api.post(path, data),
  update: (id, data) => api.put(`${path}/${id}`, data),
  delete: (id) => api.delete(`${path}/${id}`),
});
export const jobAPI = listAPI('/jobs');
export const jobSearchAPI = {
  getAll: () => api.get('/job-search'),
  get: (id) => api.get(`/job-search/${encodeURIComponent(id)}`),
  refresh: () => api.post('/job-search/refresh'),
  setHidden: (id, hidden) => api.put(`/job-search/${encodeURIComponent(id)}/hidden`, { hidden }),
  saveAnswers: (data) => api.put('/job-search/answers', data),
};
export const resumeVersionAPI = listAPI('/resume-versions');
export const snippetAPI = listAPI('/snippets');

export const siteAPI = {
  visits: (days) => api.get('/site/visits', { params: { days } }),
  status: () => api.get('/site/status'),
};

// The first visitor of the day waits for four blogs
export const newsAPI = { get: () => api.get('/news', { timeout: 30000 }) };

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

export const prepAPI = {
  get: () => api.get('/prep'),
  rate: (key, rating, today) => api.put(`/prep/reviews/${encodeURIComponent(key)}`, { rating, today }),
  getMocks: () => api.get('/prep/mocks'),
  addMock: (data) => api.post('/prep/mocks', data),
  deleteMock: (id) => api.delete(`/prep/mocks/${id}`),
  setTask: (day, task, done, today) => api.put(`/prep/days/${day}`, { task, done, today }),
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
