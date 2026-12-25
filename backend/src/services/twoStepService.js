// Two-step login: a code from the owner's phone app on top of the password.
const crypto = require('crypto');
const { query } = require('../config/database');
const { newSecret, matchStep, toBase32 } = require('../utils/totp');

const RECOVERY_CODES = 10;
const ISSUER = 'ShivaKumar_B Workspace';

// The app secret is stored encrypted. Without the server's key a copy of the database cannot make codes.
const key = () => Buffer.from(crypto.hkdfSync('sha256', process.env.TWO_STEP_KEY || process.env.JWT_REFRESH_SECRET, '', 'two-step-secret', 32));

const encrypt = (text) => {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key(), iv);
  const body = Buffer.concat([cipher.update(text, 'utf8'), cipher.final()]);
  return Buffer.concat([iv, cipher.getAuthTag(), body]).toString('base64');
};

/** null when the server's key has changed since: then only a recovery code or SUPER_ADMIN_RESET_2FA helps. */
const decrypt = (stored) => {
  try {
    const raw = Buffer.from(stored, 'base64');
    const decipher = crypto.createDecipheriv('aes-256-gcm', key(), raw.subarray(0, 12));
    decipher.setAuthTag(raw.subarray(12, 28));
    return Buffer.concat([decipher.update(raw.subarray(28)), decipher.final()]).toString('utf8');
  } catch {
    console.error('two-step: the saved secret cannot be read. Was JWT_REFRESH_SECRET or TWO_STEP_KEY changed?');
    return null;
  }
};

const clean = (code) => String(code ?? '').replace(/[\s-]/g, '').toUpperCase();
const hash = (code) => crypto.createHash('sha256').update(code).digest('hex');

// 16 letters and digits (80 random bits) each, so a plain hash is enough
const newRecoveryCodes = () => Array.from({ length: RECOVERY_CODES }, () => toBase32(crypto.randomBytes(10)).match(/.{4}/g).join('-'));
const hashes = (codes) => codes.map((c) => hash(clean(c)));

/** Starts the setup. Nothing changes at login until a first code is confirmed with turnOn. */
const startSetup = async (user) => {
  const secret = newSecret();
  await query('UPDATE users SET two_step_pending = $1 WHERE id = $2 AND NOT two_step_enabled', [encrypt(secret), user.id]);
  const name = encodeURIComponent(`${ISSUER}:${user.email || user.phone}`);
  return { secret, uri: `otpauth://totp/${name}?secret=${secret}&issuer=${encodeURIComponent(ISSUER)}` };
};

/** Recovery codes when the code is right, otherwise null. */
const turnOn = async (user, code) => {
  const secret = user.two_step_pending && decrypt(user.two_step_pending);
  const step = secret ? matchStep(secret, clean(code)) : null;
  if (step === null) return null;
  const codes = newRecoveryCodes();
  const { rowCount } = await query(
    `UPDATE users SET two_step_enabled = TRUE, two_step_secret = two_step_pending, two_step_pending = NULL,
       two_step_last_step = $1, two_step_recovery = $2
     WHERE id = $3 AND two_step_pending = $4 AND NOT two_step_enabled`,
    [step, hashes(codes), user.id, user.two_step_pending]
  );
  return rowCount ? codes : null;
};

const turnOff = (userId) => query(
  `UPDATE users SET two_step_enabled = FALSE, two_step_secret = NULL, two_step_pending = NULL,
     two_step_last_step = NULL, two_step_recovery = '{}' WHERE id = $1`,
  [userId]
);

const replaceRecoveryCodes = async (userId) => {
  const codes = newRecoveryCodes();
  await query('UPDATE users SET two_step_recovery = $1 WHERE id = $2', [hashes(codes), userId]);
  return codes;
};

/**
 * Checks a code from the app, or a recovery code. Both work once: the update itself is the check, so the same
 * code sent twice at the same moment passes only once.
 * Returns { ok, recoveryLeft } (recoveryLeft only after a recovery code).
 */
const checkCode = async (user, typed) => {
  const code = clean(typed);
  if (/^\d{6}$/.test(code)) {
    const secret = decrypt(user.two_step_secret);
    const step = secret ? matchStep(secret, code) : null;
    if (step === null) return { ok: false };
    const { rowCount } = await query(
      'UPDATE users SET two_step_last_step = $1 WHERE id = $2 AND two_step_enabled AND COALESCE(two_step_last_step, 0) < $1',
      [step, user.id]
    );
    return { ok: rowCount === 1 };
  }
  const { rows } = await query(
    `UPDATE users SET two_step_recovery = array_remove(two_step_recovery, $1)
     WHERE id = $2 AND two_step_enabled AND $1 = ANY(two_step_recovery) RETURNING cardinality(two_step_recovery) AS left`,
    [hash(code), user.id]
  );
  return rows.length ? { ok: true, recoveryLeft: rows[0].left } : { ok: false };
};

module.exports = { startSetup, turnOn, turnOff, replaceRecoveryCodes, checkCode };
