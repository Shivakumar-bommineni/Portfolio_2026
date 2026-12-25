const net = require('net');

/**
 * The visitor's own address. Requests pass through Vercel and Render, so `req.ip` is one of their machines and is the
 * same for everybody. Both put the visitor first in X-Forwarded-For.
 * Someone calling the API directly can make this up, so limits that use it also need a total limit (see rateLimiter.js),
 * and it must never decide who is allowed in.
 */
const visitorIp = (req) => {
  const candidates = [
    req.headers['x-vercel-forwarded-for'],
    req.headers['x-forwarded-for'],
    req.ip,
    req.socket?.remoteAddress,
  ];
  for (const value of candidates) {
    const first = String(value || '').split(',')[0].trim();
    if (net.isIP(first)) return first;
  }
  return 'unknown';
};

module.exports = { visitorIp };
