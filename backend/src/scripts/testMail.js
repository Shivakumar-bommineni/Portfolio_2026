// Sends one test message with your SMTP settings and explains a failure. Run: npm run mail:test
require('dotenv').config({ path: require('path').resolve(__dirname, '../../.env') });
const { isMailConfigured, sendContactEmail } = require('../services/mailService');

const HELP = {
  EAUTH: 'The server refused the sign-in. For Gmail use a 16-character App Password, not your normal password.',
  ETIMEDOUT: 'No answer from the server. The host may block this port (free Render blocks 25, 465, 587): try 2525 with Brevo.',
  ESOCKET: 'Could not connect securely. Check SMTP_HOST and SMTP_PORT.',
  EDNS: 'SMTP_HOST was not found. Check its spelling.',
};

(async () => {
  if (!isMailConfigured()) {
    console.error('Not set up: put SMTP_USER and SMTP_PASS in backend/.env');
    process.exit(1);
  }
  const host = process.env.SMTP_HOST || 'smtp.gmail.com';
  const port = process.env.SMTP_PORT || '587';
  console.log(`Sending a test through ${host}:${port} …`);
  try {
    await sendContactEmail({ name: 'Mail test', email: process.env.MAIL_FROM || process.env.SMTP_USER, message: 'Your portfolio can send email.' });
    console.log('Sent. Check your inbox (and the spam folder).');
  } catch (err) {
    console.error(`Failed: ${err.message}`);
    if (HELP[err.code]) console.error(HELP[err.code]);
    process.exit(1);
  }
})();
