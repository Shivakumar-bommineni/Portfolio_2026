// The owner's inbox of contact-form messages.
const { query } = require('../config/database');
const { isMailConfigured, sendContactEmail } = require('../services/mailService');
const { wrapAll } = require('../utils/asyncHandler');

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

const list = async (req, res) => {
  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
  const [items, counts] = await Promise.all([
    query(
      `SELECT id, name, email, message, is_read, email_status, email_error, created_at
         FROM contact_messages ORDER BY created_at DESC LIMIT $1 OFFSET $2`,
      [PAGE_SIZE, (page - 1) * PAGE_SIZE]
    ),
    query('SELECT COUNT(*)::int AS total, COUNT(*) FILTER (WHERE NOT is_read)::int AS unread FROM contact_messages'),
  ]);
  const { total, unread } = counts.rows[0];
  res.json({ success: true, messages: items.rows, page, total, unread, totalPages: Math.max(Math.ceil(total / PAGE_SIZE), 1) });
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
