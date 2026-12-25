// Codes of an authenticator app (RFC 6238: SHA-1, 6 digits, a new code every 30 seconds).
const crypto = require('crypto');

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
const STEP_SECONDS = 30;

const toBase32 = (bytes) => {
  let bits = '';
  for (const b of bytes) bits += b.toString(2).padStart(8, '0');
  return bits.match(/.{1,5}/g).map((five) => ALPHABET[parseInt(five.padEnd(5, '0'), 2)]).join('');
};

const fromBase32 = (text) => {
  const bits = [...text].map((c) => ALPHABET.indexOf(c).toString(2).padStart(5, '0')).join('');
  return Buffer.from((bits.match(/.{8}/g) || []).map((eight) => parseInt(eight, 2)));
};

const newSecret = () => toBase32(crypto.randomBytes(20));

const stepAt = (ms = Date.now()) => Math.floor(ms / 1000 / STEP_SECONDS);

const codeAt = (secret, step) => {
  const counter = Buffer.alloc(8);
  counter.writeBigUInt64BE(BigInt(step));
  const hash = crypto.createHmac('sha1', fromBase32(secret)).update(counter).digest();
  const at = hash[hash.length - 1] & 15;
  return String((hash.readUInt32BE(at) & 0x7fffffff) % 1e6).padStart(6, '0');
};

/** The time step a code belongs to, or null. One step early or late is fine: phone clocks differ a little. */
const matchStep = (secret, code, now = Date.now()) => {
  const typed = Buffer.from(String(code));
  if (typed.length !== 6) return null;
  const step = stepAt(now);
  return [step, step - 1, step + 1].find((s) => crypto.timingSafeEqual(Buffer.from(codeAt(secret, s)), typed)) ?? null;
};

module.exports = { newSecret, codeAt, stepAt, matchStep, toBase32 };
