const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const { query } = require('../config/database');
const {
  generateAccessToken,
  generateRefreshToken,
  generateSessionSelectionToken,
  verifyRefreshToken,
  verifySessionSelectionToken,
  setCookies,
  clearCookies,
  readKnownDevice,
  rememberDevice,
} = require('../utils/jwtHelper');
const { generateOTP, hashOTP, verifyOTP } = require('../utils/otpGenerator');
const { sendOTPSMS } = require('../services/smsService');
const { createAndSendNotification } = require('../services/notificationService');
const { openSession, endSessions, getSessionState } = require('../services/sessionService');
const { auditLog } = require('../middleware/requireRole');
const { verifyAccessToken } = require('../utils/jwtHelper');
const { checkCode } = require('../services/twoStepService');
const { visitorIp } = require('../utils/visitorIp');

const MAX_LOGIN_ATTEMPTS = 5;
const LOCK_DURATION_MS = 30 * 60 * 1000;    // 30 minutes
const OTP_EXPIRY_MS = 5 * 60 * 1000;         // 5 minutes
const MAX_OTP_ATTEMPTS = 3;
const REFRESH_EXPIRY_MS = 7 * 24 * 60 * 60 * 1000; // 7 days
const MAX_ACTIVE_SESSIONS = 1;

function resolveClientLocationAndIp(req, clientProvidedLocation) {
  const ipAddress = visitorIp(req);

  const vercelCity = req.headers['x-vercel-ip-city'];
  const vercelRegion = req.headers['x-vercel-ip-country-region'];
  const vercelCountry = req.headers['x-vercel-ip-country'];
  const cloudflareCountry = req.headers['cf-ipcountry'];

  let location = clientProvidedLocation;
  if (!location || location === 'Local Network' || location === 'Unknown Location') {
    if (vercelCity || vercelCountry) {
      location = [vercelCity, vercelRegion, vercelCountry].filter(Boolean).join(', ');
    } else if (cloudflareCountry) {
      location = cloudflareCountry;
    } else if (ipAddress === '127.0.0.1' || ipAddress === '::1') {
      location = 'Localhost (Development)';
    } else {
      location = 'Unknown Location';
    }
  }

  return { ipAddress, location };
}

/** Device details for a new session, cut to the column sizes. */
function sessionDetails(req, { deviceId, deviceInfo, location }) {
  const fallbackId = crypto.createHash('md5').update(`${visitorIp(req)}_${req.headers['user-agent']}`).digest('hex');
  const { ipAddress, location: place } = resolveClientLocationAndIp(req, location);
  return {
    deviceId: String(deviceId || fallbackId).slice(0, 255),
    deviceInfo: String(deviceInfo || req.headers['user-agent'] || 'Web Browser').slice(0, 255),
    location: String(place).slice(0, 255),
    ipAddress: String(ipAddress).slice(0, 50),
  };
}

/** Activity log entry for sign-in events, where req.user is not set yet. */
const logAuth = (req, user, action, details = null) =>
  auditLog(req, action, user?.id || null, 'session', details, user ? { userId: user.id, role: user.role } : null);

const hashToken = (token) => crypto.createHash('sha256').update(token).digest('hex');

const issueTokens = async (res, user, session) => {
  const payload = {
    userId: user.id,
    phone: user.phone,
    role: user.role || 'user',
    sessionId: session?.id || null,
  };
  const accessToken = generateAccessToken(payload);
  const refreshToken = generateRefreshToken(payload);

  await query('DELETE FROM refresh_tokens WHERE user_id = $1 AND expires_at < NOW()', [user.id]);
  await query(
    'INSERT INTO refresh_tokens (user_id, token_hash, expires_at) VALUES ($1, $2, $3)',
    [user.id, hashToken(refreshToken), new Date(Date.now() + REFRESH_EXPIRY_MS)]
  );

  if (session?.id) {
    await query(
      'UPDATE user_sessions SET refresh_token_hash = $1, last_active = NOW() WHERE id = $2',
      [hashToken(refreshToken), session.id]
    );
  }

  setCookies(res, accessToken, refreshToken);
  return {
    id: user.id,
    phone: user.phone,
    fullName: user.full_name,
    email: user.email,
    role: user.role || 'user',
    sessionId: session?.id || null,
    accessToken, // Dual-mode delivery for clients storing token locally
    refreshToken,
  };
};

const registrationOpen = () => process.env.ALLOW_REGISTRATION === 'true';
const REG_CLOSED = { success: false, message: 'Public registration is disabled.' };

const sendRegistrationOTP = async (req, res) => {
  if (!registrationOpen()) return res.status(403).json(REG_CLOSED);
  try {
    const { phone } = req.body;
    const existing = await query('SELECT id FROM users WHERE phone = $1', [phone]);
    if (existing.rows.length > 0) {
      return res.status(400).json({ success: false, message: 'Phone number already registered' });
    }

    await query(
      "UPDATE otps SET is_used = TRUE WHERE phone = $1 AND purpose = 'register' AND is_used = FALSE",
      [phone]
    );

    const otp = generateOTP();
    await query(
      'INSERT INTO otps (phone, otp_hash, purpose, expires_at) VALUES ($1, $2, $3, $4)',
      [phone, await hashOTP(otp), 'register', new Date(Date.now() + OTP_EXPIRY_MS)]
    );

    await sendOTPSMS(phone, otp);
    res.json({ success: true, message: 'OTP sent successfully. Valid for 5 minutes.' });
  } catch (err) {
    console.error('sendRegistrationOTP:', err);
    res.status(500).json({ success: false, message: 'Failed to send OTP' });
  }
};

const register = async (req, res) => {
  if (!registrationOpen()) return res.status(403).json(REG_CLOSED);
  try {
    const { phone, password, fullName, email, otp } = req.body;

    const otpRow = await query(
      "SELECT * FROM otps WHERE phone=$1 AND purpose='register' AND is_used=FALSE AND expires_at>NOW() ORDER BY created_at DESC LIMIT 1",
      [phone]
    );

    if (!otpRow.rows.length) {
      return res.status(400).json({ success: false, message: 'OTP expired or not found. Please request a new OTP.' });
    }

    const record = otpRow.rows[0];
    if (record.attempts >= MAX_OTP_ATTEMPTS) {
      await query('UPDATE otps SET is_used=TRUE WHERE id=$1', [record.id]);
      return res.status(400).json({ success: false, message: 'Too many OTP attempts. Please request a new OTP.' });
    }

    if (!(await verifyOTP(otp, record.otp_hash))) {
      await query('UPDATE otps SET attempts=attempts+1 WHERE id=$1', [record.id]);
      const left = MAX_OTP_ATTEMPTS - record.attempts - 1;
      return res.status(400).json({ success: false, message: `Invalid OTP. ${left} attempt(s) remaining.` });
    }

    await query('UPDATE otps SET is_used=TRUE WHERE id=$1', [record.id]);

    const result = await query(
      'INSERT INTO users (phone, password_hash, full_name, email, is_phone_verified) VALUES ($1,$2,$3,$4,TRUE) RETURNING *',
      [phone, await bcrypt.hash(password, 12), fullName, email || null]
    );

    const newUser = result.rows[0];

    const { session } = await openSession({ userId: newUser.id, ...sessionDetails(req, req.body) });
    await logAuth(req, newUser, 'REGISTER');
    const userData = await issueTokens(res, newUser, session);
    res.status(201).json({ success: true, message: 'Registration successful', user: userData });
  } catch (err) {
    console.error('register:', err);
    if (err.code === '23505') {
      return res.status(400).json({ success: false, message: 'Phone or email already exists' });
    }
    res.status(500).json({ success: false, message: 'Registration failed' });
  }
};

/**
 * Counts a login attempt before anything is checked, in one statement: many guesses sent at the same moment cannot
 * pass on an old count. Returns the number of this attempt, or null while the account is locked.
 */
const claimAttempt = async (userId) => {
  const { rows } = await query(
    `UPDATE users SET
       failed_login_attempts = CASE WHEN locked_until IS NULL THEN failed_login_attempts ELSE 0 END + 1,
       locked_until = CASE WHEN CASE WHEN locked_until IS NULL THEN failed_login_attempts ELSE 0 END + 1 >= $2 THEN $3::timestamptz END
     WHERE id = $1 AND (locked_until IS NULL OR locked_until <= NOW())
     RETURNING failed_login_attempts`,
    [userId, MAX_LOGIN_ATTEMPTS, new Date(Date.now() + LOCK_DURATION_MS)]
  );
  return rows[0]?.failed_login_attempts ?? null;
};

/** Takes back one counted attempt: the password was right and only the code is still missing. */
const releaseAttempt = (userId) => query(
  `UPDATE users SET failed_login_attempts = GREATEST(failed_login_attempts - 1, 0),
     locked_until = CASE WHEN failed_login_attempts - 1 >= $2 THEN locked_until END
   WHERE id = $1`,
  [userId, MAX_LOGIN_ATTEMPTS]
);

const login = async (req, res) => {
  try {
    const { password, code, deviceId, deviceInfo, location } = req.body;
    // Owner signs in with email (phone is still accepted)
    const identifier = String(req.body.identifier || req.body.phone || '').trim();

    const result = await query(
      'SELECT * FROM users WHERE (LOWER(email)=LOWER($1) OR phone=$1) AND is_active=TRUE',
      [identifier]
    );
    if (!result.rows.length) {
      await logAuth(req, null, 'LOGIN_FAILED', { reason: 'unknown account' });
      return res.status(401).json({ success: false, message: 'Invalid email or password' });
    }

    const user = result.rows[0];

    // The lock is for strangers. A browser the owner signed in with before may still try, with its own limit
    // (loginLimiter), so nobody can lock the owner out by typing wrong passwords.
    const knownDevice = readKnownDevice(req)?.userId === user.id;
    const locked = Boolean(user.locked_until) && new Date(user.locked_until) > new Date();

    if (locked && !knownDevice) {
      const mins = Math.ceil((new Date(user.locked_until) - Date.now()) / 60000);
      return res.status(423).json({ success: false, message: `Account locked. Try again in ${mins} minute(s).` });
    }

    const attempts = knownDevice ? 0 : await claimAttempt(user.id);
    if (attempts === null) {
      return res.status(423).json({ success: false, message: 'Account locked. Try again in 30 minute(s).' });
    }

    // A wrong password or a wrong code: both count towards the lock
    const refuse = async (action, reason, text) => {
      if (knownDevice) {
        await logAuth(req, user, action, { reason });
        return res.status(401).json({ success: false, message: text });
      }
      const isLocked = attempts >= MAX_LOGIN_ATTEMPTS;
      await logAuth(req, user, isLocked ? 'ACCOUNT_LOCKED' : action, { reason });
      const msg = isLocked
        ? 'Account locked for 30 minutes due to repeated failed attempts.'
        : `${text}. ${MAX_LOGIN_ATTEMPTS - attempts} attempt(s) remaining.`;
      return res.status(isLocked ? 423 : 401).json({ success: false, message: msg });
    };

    if (!(await bcrypt.compare(password, user.password_hash))) {
      return await refuse('LOGIN_FAILED', 'wrong password', 'Invalid email or password');
    }

    // ── Second step: a code from the phone ────────────────────────
    // Nothing below (session, cookies, attempt counter) happens before the code is right.
    if (user.two_step_enabled) {
      if (!code) {
        if (!knownDevice) await releaseAttempt(user.id);
        return res.status(403).json({ success: false, requiresTwoStep: true, message: 'Enter the code from your authenticator app.' });
      }
      const { ok, recoveryLeft } = await checkCode(user, code);
      if (!ok) return await refuse('TWO_STEP_FAILED', 'wrong code', 'That code is not correct or was already used');
      if (recoveryLeft !== undefined) {
        await logAuth(req, user, 'LOGIN_RECOVERY_CODE', { recoveryLeft });
        createAndSendNotification({
          userId: user.id,
          title: 'Security Alert: Recovery Code Used',
          message: `A recovery code was used to sign in. ${recoveryLeft} left.`,
          type: 'Security',
          metadata: { action: 'two_step' },
        }).catch(() => {});
      }
    }

    if (!locked) { // while someone is guessing, the lock stays on for everybody else
      await query(
        'UPDATE users SET failed_login_attempts=0, locked_until=NULL, updated_at=NOW() WHERE id=$1',
        [user.id]
      );
    }
    if (!knownDevice) rememberDevice(res, user.id);

    // ── One device at a time ──────────────────────────────────────
    const details = sessionDetails(req, { deviceId, deviceInfo, location });
    const { session, blocked } = await openSession({ userId: user.id, ...details });

    if (blocked) {
      await logAuth(req, user, 'LOGIN_BLOCKED_OTHER_DEVICE', { device: details.deviceInfo });
      return res.status(409).json({
        success: false,
        requiresSessionSelection: true,
        message: 'You are already signed in on another device. Log it out to continue here.',
        sessionSelectionToken: generateSessionSelectionToken({ userId: user.id, phone: user.phone }),
        // device_id is left out on purpose: knowing it would let someone pose as that device
        activeSessions: blocked.map((s) => ({
          sessionId: s.id,
          deviceInfo: s.device_info || 'Unknown Device',
          location: s.location || 'Unknown Location',
          ipAddress: s.ip_address || '127.0.0.1',
          loginTime: s.created_at,
          lastActive: s.last_active,
        })),
      });
    }

    createAndSendNotification({
      userId: user.id,
      title: 'Security Alert: New Login',
      message: `New login from ${details.deviceInfo} (${details.location}).`,
      type: 'Security',
      metadata: { sessionId: session.id },
    }).catch(() => {});

    await logAuth(req, user, 'LOGIN_SUCCESS', { device: details.deviceInfo });
    const userData = await issueTokens(res, user, session);
    return res.json({ success: true, message: 'Login successful', user: userData });
  } catch (err) {
    console.error('login:', err);
    res.status(500).json({ success: false, message: 'Login failed' });
  }
};

const forceLogoutAndLogin = async (req, res) => {
  try {
    const { sessionSelectionToken, sessionIdToRevoke, deviceId, deviceInfo, location } = req.body;

    if (!sessionSelectionToken || !sessionIdToRevoke) {
      return res.status(400).json({ success: false, message: 'sessionSelectionToken and sessionIdToRevoke are required' });
    }

    let decoded;
    try {
      decoded = verifySessionSelectionToken(sessionSelectionToken);
    } catch {
      return res.status(401).json({ success: false, message: 'Session selection expired. Please sign in again.' });
    }

    const userResult = await query('SELECT * FROM users WHERE id = $1 AND is_active = TRUE', [decoded.userId]);
    if (!userResult.rows.length) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }
    const user = userResult.rows[0];

    const details = sessionDetails(req, { deviceId, deviceInfo, location });
    const { session, stale, replaced } = await openSession({
      userId: user.id, ...details, replaceId: String(sessionIdToRevoke),
    });
    if (stale) {
      return res.status(409).json({ success: false, message: 'That device session has changed. Please sign in again.' });
    }

    if (replaced) {
      createAndSendNotification({
        userId: user.id,
        title: 'Security Alert: Device Logged Out',
        message: `Your other device was logged out because ${details.deviceInfo} signed in.`,
        type: 'Security',
        metadata: { revokedSessionId: sessionIdToRevoke },
      }).catch(() => {});
    }

    await logAuth(req, user, 'DEVICE_REPLACED', { device: details.deviceInfo });
    const userData = await issueTokens(res, user, session);
    res.json({
      success: true,
      message: 'Session replaced and login successful',
      user: userData,
    });
  } catch (err) {
    console.error('forceLogoutAndLogin:', err);
    res.status(500).json({ success: false, message: 'Failed to replace session' });
  }
};

const getActiveSessions = async (req, res) => {
  try {
    const userId = req.user.userId || req.user.id;
    const currentSessionId = req.user.sessionId;

    const { rows } = await query(
      `SELECT id, device_id, device_info, location, ip_address, created_at, last_active, is_active
       FROM user_sessions 
       WHERE user_id = $1 AND is_active = TRUE AND is_revoked = FALSE 
       ORDER BY last_active DESC`,
      [userId]
    );

    const sessions = rows.map((s) => ({
      sessionId: s.id,
      deviceId: s.device_id,
      deviceInfo: s.device_info || 'Unknown Device',
      location: s.location || 'Unknown Location',
      ipAddress: s.ip_address || '127.0.0.1',
      loginTime: s.created_at,
      lastActive: s.last_active,
      isCurrent: s.id === currentSessionId,
    }));

    res.json({ success: true, activeSessions: sessions, maxAllowed: MAX_ACTIVE_SESSIONS });
  } catch (err) {
    console.error('getActiveSessions:', err);
    res.status(500).json({ success: false, message: 'Failed to retrieve active sessions' });
  }
};

const revokeSession = async (req, res) => {
  try {
    const userId = req.user.userId || req.user.id;
    const { sessionId } = req.params;

    const { rows } = await query(
      'SELECT * FROM user_sessions WHERE id = $1 AND user_id = $2',
      [sessionId, userId]
    );

    if (!rows.length) {
      return res.status(404).json({ success: false, message: 'Session not found' });
    }

    await endSessions({ userId, sessionId, reason: 'Session was manually revoked from your account settings.' });
    await auditLog(req, 'SESSION_REVOKED', sessionId, 'session');

    res.json({ success: true, message: 'Session revoked successfully' });
  } catch (err) {
    console.error('revokeSession:', err);
    res.status(500).json({ success: false, message: 'Failed to revoke session' });
  }
};

// Single-owner app: SMS password reset is off by default (the phone number is public on the resume).
// Set ALLOW_PASSWORD_RESET=true only if you really need it.
const resetEnabled = () => process.env.ALLOW_PASSWORD_RESET === 'true';
const resetDisabled = (res) => res.status(403).json({
  success: false,
  message: 'Password reset is disabled for this private workspace. Contact the owner.',
});

const sendForgotPasswordOTP = async (req, res) => {
  if (!resetEnabled()) return resetDisabled(res);
  try {
    const { phone } = req.body;
    const userResult = await query('SELECT id FROM users WHERE phone=$1 AND is_active=TRUE', [phone]);

    if (userResult.rows.length > 0) {
      await query(
        "UPDATE otps SET is_used=TRUE WHERE phone=$1 AND purpose='forgot_password' AND is_used=FALSE",
        [phone]
      );
      const otp = generateOTP();
      await query(
        'INSERT INTO otps (phone, otp_hash, purpose, expires_at) VALUES ($1,$2,$3,$4)',
        [phone, await hashOTP(otp), 'forgot_password', new Date(Date.now() + OTP_EXPIRY_MS)]
      );
      await sendOTPSMS(phone, otp);
    }

    res.json({ success: true, message: 'If this number is registered, an OTP has been sent.' });
  } catch (err) {
    console.error('sendForgotPasswordOTP:', err);
    res.status(500).json({ success: false, message: 'Failed to send OTP' });
  }
};

const resetPassword = async (req, res) => {
  if (!resetEnabled()) return resetDisabled(res);
  try {
    const { phone, otp, newPassword } = req.body;

    const otpRow = await query(
      "SELECT * FROM otps WHERE phone=$1 AND purpose='forgot_password' AND is_used=FALSE AND expires_at>NOW() ORDER BY created_at DESC LIMIT 1",
      [phone]
    );

    if (!otpRow.rows.length) {
      return res.status(400).json({ success: false, message: 'OTP expired or not requested.' });
    }

    const record = otpRow.rows[0];
    if (record.attempts >= MAX_OTP_ATTEMPTS) {
      await query('UPDATE otps SET is_used=TRUE WHERE id=$1', [record.id]);
      return res.status(400).json({ success: false, message: 'Too many attempts. Please request a new OTP.' });
    }

    if (!(await verifyOTP(otp, record.otp_hash))) {
      await query('UPDATE otps SET attempts=attempts+1 WHERE id=$1', [record.id]);
      return res.status(400).json({ success: false, message: 'Invalid OTP.' });
    }

    await query('UPDATE otps SET is_used=TRUE WHERE id=$1', [record.id]);

    const userResult = await query('SELECT id FROM users WHERE phone=$1', [phone]);
    if (!userResult.rows.length) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    const userId = userResult.rows[0].id;
    await query(
      'UPDATE users SET password_hash=$1, failed_login_attempts=0, locked_until=NULL, updated_at=NOW() WHERE id=$2',
      [await bcrypt.hash(newPassword, 12), userId]
    );
    await endSessions({ userId, reason: 'Your password was reset. Please sign in again.' });
    await auditLog(req, 'PASSWORD_RESET', userId, 'user', null, { userId });

    clearCookies(res);
    res.json({ success: true, message: 'Password reset successful. Please log in.' });
  } catch (err) {
    console.error('resetPassword:', err);
    res.status(500).json({ success: false, message: 'Password reset failed' });
  }
};

const refreshToken = async (req, res) => {
  try {
    const token = req.cookies.refresh_token || req.cookies.cp_refresh_token || req.body.refreshToken;
    if (!token) return res.status(401).json({ success: false, message: 'Refresh token required' });

    let decoded;
    try {
      decoded = verifyRefreshToken(token);
    } catch {
      clearCookies(res);
      return res.status(401).json({ success: false, message: 'Invalid refresh token' });
    }

    // The session must still be the active one
    if (!(await getSessionState(decoded.sessionId, decoded.userId))) {
      clearCookies(res);
      return res.status(401).json({
        success: false,
        error: 'SESSION-REVOKED',
        code: 'SESSION-REVOKED',
        message: 'Your session was terminated from another device.',
      });
    }
    const session = { id: decoded.sessionId };

    const stored = await query(
      'SELECT * FROM refresh_tokens WHERE user_id=$1 AND token_hash=$2 AND expires_at>NOW()',
      [decoded.userId, hashToken(token)]
    );

    if (!stored.rows.length) {
      clearCookies(res);
      return res.status(401).json({ success: false, message: 'Session expired. Please log in again.' });
    }

    const userResult = await query('SELECT * FROM users WHERE id=$1 AND is_active=TRUE', [decoded.userId]);
    if (!userResult.rows.length) return res.status(401).json({ success: false, message: 'User not found' });

    // Keep the old token for a few seconds: two tabs (or two requests) can refresh at the same moment
    await query("UPDATE refresh_tokens SET expires_at = LEAST(expires_at, NOW() + INTERVAL '30 seconds') WHERE id=$1", [stored.rows[0].id]);
    const userData = await issueTokens(res, userResult.rows[0], session);
    res.json({ success: true, user: userData });
  } catch (err) {
    // Invalid or revoked sessions are answered above; this is a server problem, so keep the cookies.
    console.error('refreshToken:', err);
    res.status(503).json({ success: false, message: 'Service temporarily unavailable. Please try again.' });
  }
};

const logout = async (req, res) => {
  const refresh = req.cookies.refresh_token || req.cookies.cp_refresh_token;
  const header = req.headers.authorization;
  const access = header?.startsWith('Bearer ') ? header.slice(7) : req.cookies.access_token || req.cookies.cp_access_token;

  let claims = null;
  for (const [token, verify] of [[refresh, verifyRefreshToken], [access, verifyAccessToken]]) {
    if (claims || !token) continue;
    try {
      const decoded = verify(token);
      if (!decoded.purpose && decoded.sessionId) claims = decoded;
    } catch {
      // expired or invalid: try the other token
    }
  }

  clearCookies(res);
  try {
    if (refresh) await query('DELETE FROM refresh_tokens WHERE token_hash=$1', [hashToken(refresh)]);
    if (claims) {
      const ended = await endSessions({ userId: claims.userId, sessionId: claims.sessionId });
      if (ended) await logAuth(req, { id: claims.userId, role: claims.role }, 'LOGOUT');
    }
    res.json({ success: true, message: 'Logged out successfully' });
  } catch (err) {
    console.error('logout:', err);
    res.status(503).json({ success: false, message: 'Could not end the session on the server. Please try again.' });
  }
};

const getMe = async (req, res) => {
  try {
    const result = await query(
      'SELECT id, phone, full_name, email, role, is_phone_verified, created_at FROM users WHERE id=$1',
      [req.user.userId]
    );
    if (!result.rows.length) return res.status(404).json({ success: false, message: 'User not found' });
    const u = result.rows[0];
    res.json({
      success: true,
      user: {
        id: u.id,
        phone: u.phone,
        fullName: u.full_name,
        email: u.email,
        role: u.role,
        isPhoneVerified: u.is_phone_verified,
        createdAt: u.created_at,
        sessionId: req.user.sessionId || null,
        accessToken: req.token || null,
      },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Failed to fetch user' });
  }
};

const changePassword = async (req, res) => {
  try {
    const userId = req.user.userId || req.user.id;
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      return res.status(400).json({ success: false, message: 'Current password and new password are required.' });
    }

    const userResult = await query('SELECT * FROM users WHERE id = $1', [userId]);
    if (!userResult.rows.length) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }

    const user = userResult.rows[0];

    const isMatch = await bcrypt.compare(currentPassword, user.password_hash);
    if (!isMatch) {
      await auditLog(req, 'CHANGE_PASSWORD_FAILED', userId, 'user');
      return res.status(400).json({ success: false, message: 'Current password is incorrect.' });
    }

    if (currentPassword === newPassword) {
      return res.status(400).json({ success: false, message: 'New password must be different from your current password.' });
    }

    const newHash = await bcrypt.hash(newPassword, 12);
    await query('UPDATE users SET password_hash = $1, updated_at = NOW() WHERE id = $2', [newHash, userId]);

    await endSessions({
      userId,
      exceptSessionId: req.user.sessionId,
      reason: 'Your password was changed. Please sign in again.',
    });
    await auditLog(req, 'CHANGE_PASSWORD', userId, 'user');

    // Send in-app security notification
    try {
      await createAndSendNotification({
        userId: user.id,
        title: 'Security Notice: Password Updated',
        message: 'Your account password was successfully changed from your dashboard session.',
        type: 'Security',
        metadata: { action: 'change_password', timestamp: new Date().toISOString() },
      });
    } catch {
      // ignore
    }

    res.json({ success: true, message: 'Password successfully changed.' });
  } catch (err) {
    console.error('changePassword error:', err);
    res.status(500).json({ success: false, message: 'Failed to update password.' });
  }
};

module.exports = {
  sendRegistrationOTP,
  register,
  login,
  forceLogoutAndLogin,
  getActiveSessions,
  revokeSession,
  sendForgotPasswordOTP,
  resetPassword,
  refreshToken,
  logout,
  getMe,
  changePassword,
};
