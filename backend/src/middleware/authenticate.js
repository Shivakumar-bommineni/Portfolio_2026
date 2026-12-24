const { verifyAccessToken, clearCookies } = require('../utils/jwtHelper');
const { query } = require('../config/database');
const { getSessionState } = require('../services/sessionService');

const authenticate = async (req, res, next) => {
  try {
    const rawAuth = req.headers.authorization;
    let token = null;

    if (rawAuth && rawAuth.startsWith('Bearer ')) {
      token = rawAuth.slice(7);
    } else if (req.cookies) {
      token = req.cookies.access_token || req.cookies.cp_access_token;
    }

    if (!token) {
      return res.status(401).json({ success: false, message: 'Authentication required' });
    }

    let decoded;
    try {
      decoded = verifyAccessToken(token);
    } catch (error) {
      if (error.name === 'TokenExpiredError') {
        return res.status(401).json({ success: false, message: 'Token expired', code: 'TOKEN_EXPIRED' });
      }
      return res.status(401).json({ success: false, message: 'Invalid token' });
    }

    // Session-selection (and any other purpose-bound) tokens must never act as access tokens
    if (decoded.purpose) {
      return res.status(401).json({ success: false, message: 'Invalid token' });
    }

    // Every access token belongs to a session, and that session must still be active
    const state = await getSessionState(decoded.sessionId, decoded.userId);
    if (!state) {
      clearCookies(res);
      return res.status(401).json({
        success: false,
        error: 'SESSION-REVOKED',
        code: 'SESSION-REVOKED',
        message: 'Your session has been terminated because another device was logged in.',
      });
    }

    // Update last active time silently
    query('UPDATE user_sessions SET last_active = NOW() WHERE id = $1', [decoded.sessionId]).catch(() => {});

    req.user = { ...decoded, role: state.role }; // role from the database, not from the token
    req.token = token;
    next();
  } catch (error) {
    // The token was fine; checking the session failed (e.g. database restarting). Still no access,
    // but 503 instead of 401 so the app waits for the server instead of logging the owner out.
    console.error('authenticate:', error.message);
    return res.status(503).json({ success: false, message: 'Service temporarily unavailable. Please try again.' });
  }
};

module.exports = { authenticate };
