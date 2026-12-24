// One place that opens and ends login sessions. Rule: one active session per account.
const { pool, query } = require('../config/database');

const IDLE_DAYS = 7; // same lifetime as the refresh token

const REVOKE = 'UPDATE user_sessions SET is_active = FALSE, is_revoked = TRUE, revoked_at = NOW()';
const ACTIVE = 'is_active = TRUE AND is_revoked = FALSE';

/** Close the live sockets of ended sessions. With a reason, the device is told to log out first. */
const dropSockets = (ids, reason) => {
  try {
    const io = require('./socketService').getIO(); // lazy: socketService also uses this file
    ids.forEach((id) => {
      if (reason) io.to(`session:${id}`).emit('ForceLogout', { reason });
      io.in(`session:${id}`).disconnectSockets();
    });
  } catch (err) {
    console.warn('Socket disconnect skipped:', err.message);
  }
};

/**
 * End one session (sessionId), or every session of the user except exceptSessionId.
 * Also deletes the matching refresh tokens.
 */
const endSessions = async ({ userId, sessionId = null, exceptSessionId = null, reason = null }) => {
  const { rows } = await query(
    `${REVOKE} WHERE user_id = $1 AND ${ACTIVE}
       AND ($2::uuid IS NULL OR id = $2::uuid)
       AND ($3::uuid IS NULL OR id <> $3::uuid)
     RETURNING id, refresh_token_hash`,
    [userId, sessionId, exceptSessionId]
  );

  if (sessionId) {
    await query('DELETE FROM refresh_tokens WHERE user_id = $1 AND token_hash = ANY($2)', [
      userId,
      rows.map((r) => r.refresh_token_hash).filter(Boolean),
    ]);
  } else {
    await query(
      `DELETE FROM refresh_tokens WHERE user_id = $1 AND token_hash IS DISTINCT FROM
         (SELECT refresh_token_hash FROM user_sessions WHERE id = $2::uuid)`,
      [userId, exceptSessionId]
    );
  }

  dropSockets(rows.map((r) => r.id), reason);
  return rows.length;
};

/**
 * Start the user's single session.
 *  - Another device is active and replaceId is not given → { blocked: [that session] }
 *  - replaceId no longer matches the active session      → { stale: true }
 *  - Otherwise every older session ends and              → { session, replaced }
 */
const openSession = async ({ userId, deviceId, deviceInfo, ipAddress, location, replaceId = null }) => {
  const client = await pool.connect();
  let ended = [];
  let replaced = false;
  let session;
  try {
    await client.query('BEGIN');
    // Lock the user row so two logins at the same moment are handled one after the other
    await client.query('SELECT id FROM users WHERE id = $1 FOR UPDATE', [userId]);
    await client.query(
      `${REVOKE} WHERE user_id = $1 AND ${ACTIVE} AND last_active < NOW() - ($2 * INTERVAL '1 day')`,
      [userId, IDLE_DAYS]
    );

    const { rows: active } = await client.query(
      `SELECT * FROM user_sessions WHERE user_id = $1 AND ${ACTIVE}`,
      [userId]
    );
    const sameDevice = active.some((s) => s.device_id === deviceId);

    if (active.length && replaceId && !active.some((s) => s.id === replaceId)) {
      await client.query('ROLLBACK');
      return { stale: true };
    }
    if (active.length && !replaceId && !sameDevice) {
      await client.query('COMMIT');
      return { blocked: active };
    }

    ({ rows: ended } = await client.query(
      `${REVOKE} WHERE user_id = $1 AND ${ACTIVE} RETURNING id, refresh_token_hash`,
      [userId]
    ));
    await client.query('DELETE FROM refresh_tokens WHERE user_id = $1', [userId]);
    ({ rows: [session] } = await client.query(
      `INSERT INTO user_sessions (user_id, device_id, device_info, location, ip_address, is_active, is_revoked)
       VALUES ($1, $2, $3, $4, $5, TRUE, FALSE) RETURNING *`,
      [userId, deviceId, deviceInfo, location, ipAddress]
    ));
    await client.query('COMMIT');
    replaced = Boolean(replaceId) && ended.length > 0;
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    throw err;
  } finally {
    client.release();
  }

  dropSockets(ended.map((r) => r.id), replaced ? 'You signed in on another device, so this one was logged out.' : null);
  return { session, replaced };
};

/** Is this token's session still allowed? Returns { role } or null. */
const getSessionState = async (sessionId, userId) => {
  if (!sessionId || !userId) return null;
  const { rows } = await query(
    `SELECT s.is_active, s.is_revoked, u.is_active AS user_active, u.role
       FROM user_sessions s JOIN users u ON u.id = s.user_id
      WHERE s.id = $1 AND s.user_id = $2`,
    [sessionId, userId]
  );
  const r = rows[0];
  return r && r.is_active && !r.is_revoked && r.user_active ? { role: r.role } : null;
};

module.exports = { openSession, endSessions, getSessionState };
