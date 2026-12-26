const rateLimit = require('express-rate-limit');
const { visitorIp } = require('../utils/visitorIp');
const { readKnownDevice } = require('../utils/jwtHelper');

const MINUTE = 60 * 1000;
const makeMsg = (msg) => ({ success: false, message: msg });

/**
 * One limit per visitor plus a much higher one for everybody together: the visitor's address can be faked,
 * the total cannot. The visitor limit comes first, so requests it refuses are not counted in the total.
 */
const visitorAndTotal = ({ windowMs, perVisitor, total, message }) => [
  rateLimit({ windowMs, max: perVisitor, keyGenerator: visitorIp, standardHeaders: true, legacyHeaders: false, message }),
  rateLimit({ windowMs, max: total, keyGenerator: () => 'all', standardHeaders: false, legacyHeaders: false, message }),
];

const apiLimiter = visitorAndTotal({
  windowMs: 15 * MINUTE, perVisitor: 300, total: 3000,
  message: makeMsg('Too many requests. Please try again later.'),
});

const contactLimiter = visitorAndTotal({
  windowMs: 60 * MINUTE, perVisitor: 5, total: 40,
  message: makeMsg('Too many messages sent. Please try again later.'),
});

const visitLimiter = visitorAndTotal({
  windowMs: 15 * MINUTE, perVisitor: 20, total: 1000,
  message: makeMsg('Too many visits counted.'),
});

const chatLimiter = visitorAndTotal({
  windowMs: MINUTE, perVisitor: 15, total: 120,
  message: { error: 'Too many messages. Please wait a moment before trying again.' },
});

const otpLimiter = rateLimit({
  windowMs: 10 * MINUTE,
  max: 3,
  keyGenerator: (req) => `${visitorIp(req)}|${req.body?.phone || ''}`,
  message: makeMsg('Too many OTP requests. Please wait 10 minutes.'),
});

const loginLimiter = rateLimit({
  windowMs: 15 * MINUTE,
  max: 10,
  // The owner's own browser has its own count, so attempts made elsewhere cannot use it up
  keyGenerator: (req) => {
    const device = readKnownDevice(req);
    if (device) return `device|${device.jti}`;
    return `${visitorIp(req)}|${String(req.body?.identifier || req.body?.phone || '').trim().toLowerCase()}`;
  },
  message: makeMsg('Too many login attempts. Please try again in 15 minutes.'),
});

const refreshLimiter = rateLimit({
  windowMs: MINUTE,
  max: 10,
  keyGenerator: visitorIp,
  message: makeMsg('Too many token refresh requests.'),
});

// Signed-in owner: password and code checks of the two-step settings
const twoStepLimiter = rateLimit({
  windowMs: 15 * MINUTE,
  max: 15,
  keyGenerator: (req) => req.user.userId,
  message: makeMsg('Too many attempts. Please try again in 15 minutes.'),
});

const backupLimiter = rateLimit({
  windowMs: 15 * MINUTE,
  max: 20,
  keyGenerator: (req) => req.user.userId,
  message: makeMsg('Too many backups in a short time. Please try again in 15 minutes.'),
});

const resetLimiter = rateLimit({
  windowMs: 15 * MINUTE,
  max: 5,
  keyGenerator: (req) => `${visitorIp(req)}|${req.body?.phone || ''}`,
  message: makeMsg('Too many reset attempts. Please try again later.'),
});

module.exports = { apiLimiter, contactLimiter, visitLimiter, chatLimiter, resetLimiter, otpLimiter, loginLimiter, refreshLimiter, twoStepLimiter, backupLimiter };
