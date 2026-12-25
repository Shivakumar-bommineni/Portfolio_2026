const crypto = require('crypto');
const jwt = require('jsonwebtoken');

const TOKEN_OPTIONS = { issuer: 'securepay', audience: 'securepay-client' };

const generateAccessToken = (payload) =>
  jwt.sign(payload, process.env.JWT_ACCESS_SECRET, {
    ...TOKEN_OPTIONS,
    expiresIn: process.env.JWT_ACCESS_EXPIRES || '15m',
  });

const generateRefreshToken = (payload) =>
  jwt.sign(payload, process.env.JWT_REFRESH_SECRET, {
    ...TOKEN_OPTIONS,
    expiresIn: process.env.JWT_REFRESH_EXPIRES || '7d',
    jwtid: crypto.randomUUID(), // two tokens made in the same second must still differ
  });

const generateSessionSelectionToken = (payload) =>
  jwt.sign({ ...payload, purpose: 'session_selection' }, process.env.JWT_ACCESS_SECRET, {
    ...TOKEN_OPTIONS,
    expiresIn: '5m',
  });

// Strict checks: our algorithm, issuer and audience. No fallback.
const VERIFY_OPTIONS = { ...TOKEN_OPTIONS, algorithms: ['HS256'] };

const verifyAccessToken = (token) => jwt.verify(token, process.env.JWT_ACCESS_SECRET, VERIFY_OPTIONS);

const verifyRefreshToken = (token) => {
  const decoded = jwt.verify(token, process.env.JWT_REFRESH_SECRET, VERIFY_OPTIONS);
  if (decoded.purpose) throw new Error('Wrong token type');
  return decoded;
};

const verifySessionSelectionToken = (token) => {
  const decoded = jwt.verify(token, process.env.JWT_ACCESS_SECRET, VERIFY_OPTIONS);
  if (decoded.purpose !== 'session_selection') throw new Error('Wrong token type');
  return decoded;
};

// Marks a browser the owner has signed in with. It gives no access: the password is still needed.
const KNOWN_DEVICE_COOKIE = 'cp_known_device';
const KNOWN_DEVICE_DAYS = 180;

/** { userId, jti } of a browser that signed in before, or null. */
const readKnownDevice = (req) => {
  try {
    const decoded = jwt.verify(req.cookies[KNOWN_DEVICE_COOKIE], process.env.JWT_REFRESH_SECRET, VERIFY_OPTIONS);
    return decoded.purpose === 'known_device' ? decoded : null;
  } catch {
    return null;
  }
};

const isProd = () => process.env.NODE_ENV === 'production';

const setCookies = (res, accessToken, refreshToken) => {
  const cookieOpts = {
    httpOnly: true,
    secure: isProd(),
    sameSite: isProd() ? 'none' : 'lax', // 'none' required for cross-domain HTTPS (e.g. Vercel frontend to Render backend)
    path: '/',
  };

  // Older versions scoped the refresh cookies to /api/auth/refresh; remove those so they are not read first
  res.clearCookie('refresh_token', { ...cookieOpts, path: '/api/auth/refresh' });
  res.clearCookie('cp_refresh_token', { ...cookieOpts, path: '/api/auth/refresh' });

  // Base cookies
  res.cookie('access_token', accessToken, {
    ...cookieOpts,
    maxAge: 15 * 60 * 1000,
  });

  res.cookie('refresh_token', refreshToken, {
    ...cookieOpts,
    maxAge: 7 * 24 * 60 * 60 * 1000,
    path: '/api/auth', // logout needs it too
  });

  // Namespaced cookies (cp_ prefix from auth-and-mdm guide)
  res.cookie('cp_access_token', accessToken, {
    ...cookieOpts,
    maxAge: 15 * 60 * 1000,
  });

  res.cookie('cp_refresh_token', refreshToken, {
    ...cookieOpts,
    maxAge: 7 * 24 * 60 * 60 * 1000,
    path: '/api/auth',
  });
};

const rememberDevice = (res, userId) => {
  const token = jwt.sign({ userId, purpose: 'known_device' }, process.env.JWT_REFRESH_SECRET, {
    ...TOKEN_OPTIONS, expiresIn: `${KNOWN_DEVICE_DAYS}d`, jwtid: crypto.randomUUID(),
  });
  res.cookie(KNOWN_DEVICE_COOKIE, token, {
    httpOnly: true, secure: isProd(), sameSite: isProd() ? 'none' : 'lax', path: '/api/auth',
    maxAge: KNOWN_DEVICE_DAYS * 24 * 60 * 60 * 1000,
  });
};

// The known-device cookie stays: it only says that this browser has signed in before
const clearCookies = (res) => {
  const base = { httpOnly: true, secure: isProd(), sameSite: isProd() ? 'none' : 'lax' };
  ['access_token', 'cp_access_token', 'cp_user'].forEach((name) => res.clearCookie(name, { ...base, path: '/' }));
  ['refresh_token', 'cp_refresh_token'].forEach((name) =>
    ['/', '/api/auth', '/api/auth/refresh'].forEach((path) => res.clearCookie(name, { ...base, path }))
  );
};

module.exports = {
  generateAccessToken,
  generateRefreshToken,
  generateSessionSelectionToken,
  verifyAccessToken,
  verifyRefreshToken,
  verifySessionSelectionToken,
  setCookies,
  readKnownDevice,
  rememberDevice,
  clearCookies,
};
