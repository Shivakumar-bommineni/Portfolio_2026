// Sends email over SMTP. Works with any provider: set SMTP_HOST / SMTP_PORT / SMTP_USER / SMTP_PASS.
// Gmail (default, for local use): smtp.gmail.com:587 with a Google "App Password".
// Free Render blocks 25, 465 and 587, so use a provider that also offers 2525 (e.g. Brevo).
const nodemailer = require('nodemailer');

const escapeHtml = (s) => String(s)
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;').replace(/'/g, '&#039;');

const isMailConfigured = () => Boolean(process.env.SMTP_USER && process.env.SMTP_PASS);

let transporter;
const getTransporter = () => {
  if (!transporter) {
    const host = process.env.SMTP_HOST || 'smtp.gmail.com';
    const port = parseInt(process.env.SMTP_PORT || '587', 10);
    transporter = nodemailer.createTransport({
      host,
      port,
      secure: port === 465,
      requireTLS: port !== 465 && !['localhost', '127.0.0.1'].includes(host), // never send the password unencrypted
      auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
      connectionTimeout: 10000,
      greetingTimeout: 10000,
      socketTimeout: 20000,
    });
  }
  return transporter;
};

/** Mail one contact-form message to the owner. Replying goes straight to the visitor. */
const sendContactEmail = ({ name, email, message }) =>
  getTransporter().sendMail({
    // Some providers log in with a different address than the verified sender, hence MAIL_FROM
    from: { name: 'Portfolio Contact', address: process.env.MAIL_FROM || process.env.SMTP_USER },
    to: process.env.SMTP_TO || process.env.MAIL_FROM || process.env.SMTP_USER,
    replyTo: { name, address: email },
    subject: `Portfolio contact from ${name.replace(/[\r\n]+/g, ' ')}`,
    text: `Name: ${name}\nEmail: ${email}\n\n${message}`,
    html: `<div style="font-family:sans-serif;max-width:560px">
  <h2 style="margin:0 0 12px">New portfolio message</h2>
  <p style="margin:0 0 4px"><b>Name:</b> ${escapeHtml(name)}</p>
  <p style="margin:0 0 16px"><b>Email:</b> ${escapeHtml(email)}</p>
  <div style="white-space:pre-wrap;line-height:1.6;background:#f8fafc;border-left:4px solid #2563eb;padding:14px">${escapeHtml(message)}</div>
</div>`,
  });

/** The daily reminder (reminderService.js). */
const sendReminderEmail = ({ to, title, lines }) => {
  const site = (process.env.CLIENT_URL || process.env.FRONTEND_URL || '').replace(/\/+$/, '');
  return getTransporter().sendMail({
    from: { name: 'Developer Workspace', address: process.env.MAIL_FROM || process.env.SMTP_USER },
    to,
    subject: title,
    text: `${lines.map((l) => `- ${l}`).join('\n')}${site ? `\n\n${site}/calendar` : ''}`,
    html: `<div style="font-family:sans-serif;max-width:560px">
  <h2 style="margin:0 0 12px">${escapeHtml(title)}</h2>
  <ul style="margin:0 0 16px;padding-left:20px;line-height:1.8">${lines.map((l) => `<li>${escapeHtml(l)}</li>`).join('')}</ul>
  ${site ? `<a href="${escapeHtml(site)}/calendar">Open your calendar</a>` : ''}
</div>`,
  });
};

module.exports = { isMailConfigured, sendContactEmail, sendReminderEmail };
