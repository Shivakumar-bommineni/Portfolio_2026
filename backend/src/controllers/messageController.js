// The owner's inbox of contact-form messages.
const { query } = require('../config/database');
const { isMailConfigured, sendContactEmail } = require('../services/mailService');
const { wrapAll } = require('../utils/asyncHandler');
const { pageOf, sizeOf, searchOf, sinceOf } = require('../utils/listQuery');

const PAGE_SIZE = 20;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const notFound = (res) => res.status(404).json({ success: false, message: 'Message not found' });

/** Send one saved message by email and record what happened. */
const deliverByEmail = async (msg) => {
  let status = 'off';
  let error = 'Email is not set up on the server (SMTP_USER / SMTP_PASS).';
  if (isMailConfigured()) {
    try {
      await sendContactEmail(msg);
      status = 'sent';
      error = null;
    } catch (err) {
      console.error('Email send error:', err.message);
      status = 'failed';
      error = String(err.message).slice(0, 300);
    }
  }
  await query('UPDATE contact_messages SET email_status = $1, email_error = $2 WHERE id = $3', [status, error, msg.id]);
  return { status, error };
};

/** ?page, ?size, ?filter=unread, ?since=days, ?search=text in the name, email or message. */
const list = async (req, res) => {
  const page = pageOf(req.query);
  const pageSize = sizeOf(req.query.size, PAGE_SIZE);
  // All conditions are always in the query; one that is not used is simply true
  const where = `WHERE (NOT $1::boolean OR NOT is_read)
    AND ($2::text = '' OR name ILIKE $2 OR email ILIKE $2 OR message ILIKE $2)
    AND ($3::int IS NULL OR created_at >= NOW() - $3::int * INTERVAL '1 day')`;
  const match = [req.query.filter === 'unread', searchOf(req.query), sinceOf(req.query)];
  const [items, found, counts] = await Promise.all([
    query(
      `SELECT id, name, email, message, is_read, email_status, email_error, created_at
         FROM contact_messages ${where} ORDER BY created_at DESC, id LIMIT $4 OFFSET $5`,
      [...match, pageSize, (page - 1) * pageSize]
    ),
    query(`SELECT COUNT(*)::int AS total FROM contact_messages ${where}`, match),
    query('SELECT COUNT(*)::int AS unread FROM contact_messages WHERE NOT is_read'),
  ]);
  const { total } = found.rows[0];
  res.json({ success: true, messages: items.rows, page, pageSize, total, unread: counts.rows[0].unread, totalPages: Math.max(Math.ceil(total / pageSize), 1), canFilter: true });
};

const markRead = async (req, res) => {
  req.activityLogged = true; // opening a message is not worth an activity entry
  if (!UUID.test(req.params.id)) return notFound(res);
  const { rowCount } = await query('UPDATE contact_messages SET is_read = TRUE WHERE id = $1', [req.params.id]);
  return rowCount ? res.json({ success: true }) : notFound(res);
};

const resend = async (req, res) => {
  req.activityLogged = true; // re-sending a mail changes nothing worth logging
  if (!UUID.test(req.params.id)) return notFound(res);
  const { rows } = await query('SELECT * FROM contact_messages WHERE id = $1', [req.params.id]);
  if (!rows.length) return notFound(res);
  const { status, error } = await deliverByEmail(rows[0]);
  return res.json({ success: status === 'sent', emailStatus: status, emailError: error });
};

const remove = async (req, res) => {
  if (!UUID.test(req.params.id)) return notFound(res);
  const { rowCount } = await query('DELETE FROM contact_messages WHERE id = $1', [req.params.id]);
  return rowCount ? res.json({ success: true }) : notFound(res);
};

module.exports = { ...wrapAll({ list, markRead, resend, remove }), deliverByEmail };
