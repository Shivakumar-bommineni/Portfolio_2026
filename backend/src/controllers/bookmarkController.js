const { wrapAll } = require('../utils/asyncHandler');
const { pool } = require('../config/database');
const https = require('https');
const http  = require('http');
const { URL } = require('url');

const dns = require('dns').promises;
const net = require('net');

const isPrivateIp = (ip) => {
  if (net.isIPv6(ip)) {
    const l = ip.toLowerCase();
    return l === '::1' || l === '::' || l.startsWith('fc') || l.startsWith('fd') || l.startsWith('fe80') || l.startsWith('::ffff:');
  }
  const [a, b] = ip.split('.').map(Number);
  return a === 0 || a === 10 || a === 127 || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 168) || (a === 100 && b >= 64 && b <= 127) || a >= 224;
};

// SSRF guard: only public http(s) hosts
const isSafeUrl = async (raw) => {
  try {
    const u = new URL(raw);
    if (!['http:', 'https:'].includes(u.protocol)) return false;
    const host = u.hostname.replace(/^\[|\]$/g, '');
    const addrs = net.isIP(host) ? [{ address: host }] : await dns.lookup(host, { all: true });
    return addrs.length > 0 && addrs.every((a) => !isPrivateIp(a.address));
  } catch {
    return false;
  }
};

/* Fetch page title + favicon from a URL (best-effort, 3s timeout) */
const fetchMeta = (rawUrl) => new Promise(async (resolve) => {
  if (!(await isSafeUrl(rawUrl))) return resolve({ title: rawUrl, favicon: '' });
  try {
    const parsed = new URL(rawUrl);
    const favicon = `${parsed.protocol}//${parsed.hostname}/favicon.ico`;
    const lib = parsed.protocol === 'https:' ? https : http;
    const req = lib.get(rawUrl, { timeout: 3000, headers: { 'User-Agent': 'Mozilla/5.0' } }, (res) => {
      let html = '';
      res.setEncoding('utf8');
      res.on('data', (c) => { html += c; if (html.length > 8000) res.destroy(); });
      res.on('end', () => {
        const match = html.match(/<title[^>]*>([^<]{1,200})<\/title>/i);
        const title = match ? match[1].trim().replace(/\s+/g, ' ') : parsed.hostname;
        resolve({ title, favicon });
      });
    });
    req.on('error', () => resolve({ title: rawUrl, favicon: '' }));
    req.on('timeout', () => { req.destroy(); resolve({ title: rawUrl, favicon: '' }); });
  } catch {
    resolve({ title: rawUrl, favicon: '' });
  }
});

exports.getAll = async (req, res) => {
  const { rows } = await pool.query(
    'SELECT * FROM bookmarks WHERE user_id=$1 ORDER BY created_at DESC',
    [req.user.userId]
  );
  res.json({ bookmarks: rows });
};

exports.create = async (req, res) => {
  const { url, title: manualTitle, description, tags } = req.body;
  if (!url) return res.status(400).json({ message: 'URL is required' });
  try {
    if (!['http:', 'https:'].includes(new URL(url).protocol)) throw new Error('bad');
  } catch {
    return res.status(400).json({ message: 'A valid http(s) URL is required' });
  }

  const { title: fetchedTitle, favicon } = await fetchMeta(url);
  const title = manualTitle?.trim() || fetchedTitle;

  const { rows } = await pool.query(
    `INSERT INTO bookmarks (user_id,url,title,description,favicon,tags)
     VALUES ($1,$2,$3,$4,$5,$6) RETURNING *`,
    [req.user.userId, url, title, description||'', favicon, tags||[]]
  );
  res.status(201).json({ bookmark: rows[0] });
};

exports.update = async (req, res) => {
  const { title, description, tags } = req.body;
  const { rows } = await pool.query(
    `UPDATE bookmarks SET title=$1,description=$2,tags=$3 WHERE id=$4 AND user_id=$5 RETURNING *`,
    [title, description||'', tags||[], req.params.id, req.user.userId]
  );
  if (!rows[0]) return res.status(404).json({ message: 'Not found' });
  res.json({ bookmark: rows[0] });
};

exports.remove = async (req, res) => {
  await pool.query('DELETE FROM bookmarks WHERE id=$1 AND user_id=$2', [req.params.id, req.user.userId]);
  res.json({ success: true });
};

module.exports = wrapAll(exports);
