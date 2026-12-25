const bcrypt = require('bcryptjs');
const { query } = require('../config/database');
const twoStep = require('../services/twoStepService');
const { createAndSendNotification } = require('../services/notificationService');
const { auditLog } = require('../middleware/requireRole');

const load = async (req) => (await query('SELECT * FROM users WHERE id = $1', [req.user.userId])).rows[0];
const refuse = (res, message) => res.status(400).json({ success: false, message });

const announce = (userId, title, message) =>
  createAndSendNotification({ userId, title, message, type: 'Security', metadata: { action: 'two_step' } }).catch(() => {});

/** The signed-in user after the password check, or null when the answer has been sent. */
const withPassword = async (req, res) => {
  const user = await load(req);
  if (await bcrypt.compare(String(req.body.password || ''), user.password_hash)) return user;
  await auditLog(req, 'TWO_STEP_FAILED', user.id, 'user', { reason: 'wrong password' });
  refuse(res, 'The password is not correct.');
  return null;
};

/** The same, and a code from the app or a recovery code too. */
const withPasswordAndCode = async (req, res) => {
  const user = await withPassword(req, res);
  if (!user) return null;
  if (!user.two_step_enabled) { refuse(res, 'Two-step login is not turned on.'); return null; }
  if ((await twoStep.checkCode(user, req.body.code)).ok) return user;
  await auditLog(req, 'TWO_STEP_FAILED', user.id, 'user', { reason: 'wrong code' });
  refuse(res, 'That code is not correct or was already used. Wait for the next one.');
  return null;
};

const status = async (req, res) => {
  const user = await load(req);
  res.json({ success: true, enabled: user.two_step_enabled, recoveryLeft: user.two_step_recovery.length });
};

const setup = async (req, res) => {
  const user = await withPassword(req, res);
  if (!user) return undefined;
  if (user.two_step_enabled) return refuse(res, 'Two-step login is already on.');
  res.set('Cache-Control', 'no-store');
  return res.json({ success: true, ...(await twoStep.startSetup(user)) });
};

const enable = async (req, res) => {
  const user = await load(req);
  if (user.two_step_enabled) return refuse(res, 'Two-step login is already on.');
  const recoveryCodes = await twoStep.turnOn(user, req.body.code);
  if (!recoveryCodes) return refuse(res, 'That code is not correct. Check that the time on your phone is set automatically, then try the next code.');
  await auditLog(req, 'TWO_STEP_ENABLED', user.id, 'user');
  announce(user.id, 'Two-step login is on', 'From now on, signing in needs your password and a code from your phone.');
  res.set('Cache-Control', 'no-store');
  return res.json({ success: true, recoveryCodes });
};

const disable = async (req, res) => {
  const user = await withPasswordAndCode(req, res);
  if (!user) return;
  await twoStep.turnOff(user.id);
  await auditLog(req, 'TWO_STEP_DISABLED', user.id, 'user');
  announce(user.id, 'Two-step login is off', 'Signing in needs only your password now.');
  res.json({ success: true });
};

const newRecoveryCodes = async (req, res) => {
  const user = await withPasswordAndCode(req, res);
  if (!user) return;
  const recoveryCodes = await twoStep.replaceRecoveryCodes(user.id);
  await auditLog(req, 'TWO_STEP_NEW_RECOVERY_CODES', user.id, 'user');
  res.set('Cache-Control', 'no-store');
  res.json({ success: true, recoveryCodes });
};

module.exports = require('../utils/asyncHandler').wrapAll({ status, setup, enable, disable, newRecoveryCodes });
