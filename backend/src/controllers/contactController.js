const { query } = require('../config/database');
const { visitorIp } = require('../utils/visitorIp');
const { createAndSendNotification } = require('../services/notificationService');
const { deliverByEmail } = require('./messageController');

const EMAIL = /^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/;
const text = (v) => (typeof v === 'string' ? v.trim() : '');
const SENT = { success: true, message: 'Message sent successfully!' };

/** Tell the owner in the app, then by email. Runs after the visitor already has an answer. */
const tellOwner = async (msg) => {
  const { rows: owners } = await query("SELECT id FROM users WHERE role = 'super_admin' AND is_active = TRUE");
  await Promise.all(owners.map((o) => createAndSendNotification({
    userId: o.id,
    title: `New message from ${msg.name}`.slice(0, 255),
    message: msg.message.slice(0, 160),
    type: 'Message',
    forRole: 'super_admin',
    sourceType: 'contact.message',
    metadata: { link: '/messages', messageId: msg.id },
  }).catch((err) => console.error('Contact notification error:', err.message))));
  await deliverByEmail(msg);
};

exports.send = async (req, res) => {
  const body = req.body || {};
  // Spam trap: people never see this field, form-filling bots do
  if (body.website) return res.json(SENT);

  const name = text(body.name).slice(0, 100);
  const email = text(body.email);
  const message = text(body.message).slice(0, 5000);
  if (!name || !email || !message) {
    return res.status(400).json({ success: false, message: 'All fields are required.' });
  }
  if (email.length > 254 || !EMAIL.test(email)) {
    return res.status(400).json({ success: false, message: 'Please provide a valid email address.' });
  }

  try {
    // Saved first, so nothing is lost when email is down
    const { rows } = await query(
      'INSERT INTO contact_messages (name, email, message, ip_address) VALUES ($1, $2, $3, $4) RETURNING *',
      [name, email, message, visitorIp(req)]
    );
    res.json(SENT);
    tellOwner(rows[0]).catch((err) => console.error('Contact follow-up error:', err.message));
  } catch (err) {
    console.error('Contact save error:', err.message);
    res.status(500).json({ success: false, message: 'Failed to send your message. Please try again.' });
  }
};
