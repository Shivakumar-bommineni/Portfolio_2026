const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../../.env') });
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });
require('dotenv').config();

const bcrypt = require('bcryptjs');
const { pool, query } = require('../config/database');
const { turnOff } = require('../services/twoStepService');

/**
 * Owner account seed. This app has a single owner (super_admin); credentials come
 * from environment variables only — never hardcode them in source.
 *   SUPER_ADMIN_EMAIL, SUPER_ADMIN_PASSWORD (required in production)
 *   SUPER_ADMIN_PHONE, SUPER_ADMIN_NAME     (optional)
 * The password is used when the account is created. To overwrite it later from env,
 * set SUPER_ADMIN_RESET_PASSWORD=true for one start, then remove it.
 * Phone and recovery codes lost: SUPER_ADMIN_RESET_2FA=true for one start turns the two-step login off.
 */
const seed = async (closePool = false) => {
  const email = (process.env.SUPER_ADMIN_EMAIL || '').trim().toLowerCase();
  const password = process.env.SUPER_ADMIN_PASSWORD;
  const phone = process.env.SUPER_ADMIN_PHONE || '+917991234567';
  const name = process.env.SUPER_ADMIN_NAME || 'Shivakumar Admin';

  try {
    if (!email || !password) {
      console.warn('⚠️ SUPER_ADMIN_EMAIL / SUPER_ADMIN_PASSWORD not set — owner seed skipped.');
      return;
    }

    const existing = await query(
      'SELECT id, password_hash FROM users WHERE LOWER(email) = $1 OR phone = $2 ORDER BY (LOWER(email) = $1) DESC LIMIT 1',
      [email, phone]
    );

    if (existing.rows.length > 0) {
      const reset = process.env.SUPER_ADMIN_RESET_PASSWORD === 'true' &&
        !(await bcrypt.compare(password, existing.rows[0].password_hash));
      const hash = reset ? await bcrypt.hash(password, 12) : existing.rows[0].password_hash;
      await query(
        `UPDATE users SET role = 'super_admin', email = $1, password_hash = $2, is_active = TRUE,
           failed_login_attempts = 0, locked_until = NULL, updated_at = NOW() WHERE id = $3`,
        [email, hash, existing.rows[0].id]
      );
      if (reset) {
        await query(
          `UPDATE user_sessions SET is_active = FALSE, is_revoked = TRUE, revoked_at = NOW() WHERE user_id = $1`,
          [existing.rows[0].id]
        );
        await query('DELETE FROM refresh_tokens WHERE user_id = $1', [existing.rows[0].id]);
        console.log('ℹ️  Owner password reset from environment. Remove SUPER_ADMIN_RESET_PASSWORD now.');
      }
      if (process.env.SUPER_ADMIN_RESET_2FA === 'true') {
        await turnOff(existing.rows[0].id);
        console.log('ℹ️  Two-step login turned off from environment. Remove SUPER_ADMIN_RESET_2FA now.');
      }
      console.log('ℹ️  Owner account verified / synced from environment.');
      return;
    }

    await query(
      `INSERT INTO users (phone, password_hash, full_name, email, role, is_phone_verified)
       VALUES ($1, $2, $3, $4, 'super_admin', TRUE)`,
      [phone, await bcrypt.hash(password, 12), name, email]
    );
    console.log(`✅ Owner account created for ${email}`);
  } catch (err) {
    console.error('❌ Super admin seeding error:', err.message);
  } finally {
    if (closePool) await pool.end();
  }
};

if (require.main === module) {
  seed(true).catch((err) => {
    console.error('❌', err.message);
    process.exit(1);
  });
}

module.exports = { seed };
