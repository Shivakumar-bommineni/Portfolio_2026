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

const MAX_HTML = 100000; // some sites put a lot before the title
const MAX_WAIT_MS = 5000;

/* Fetch page title + favicon from a URL (best-effort, 3s timeout) */
const fetchMeta = (rawUrl) => new Promise(async (resolve) => {
  if (!(await isSafeUrl(rawUrl))) return resolve({ title: rawUrl, favicon: '' });
  try {
    setTimeout(() => resolve({ title: rawUrl, favicon: '' }), MAX_WAIT_MS).unref(); // a page that keeps dripping data
    const parsed = new URL(rawUrl);
    const favicon = `${parsed.protocol}//${parsed.hostname}/favicon.ico`;
    const lib = parsed.protocol === 'https:' ? https : http;
    const req = lib.get(rawUrl, { timeout: 3000, headers: { 'User-Agent': 'Mozilla/5.0' } }, (res) => {
      let html = '';
      const done = () => {
        const match = html.match(/<title[^>]*>([^<]{1,200})<\/title>/i);
        const title = match ? match[1].trim().replace(/\s+/g, ' ') : parsed.hostname;
        resolve({ title, favicon });
      };
      res.setEncoding('utf8');
      res.on('data', (c) => { html += c; if (html.length > MAX_HTML || /<\/title>/i.test(html)) { done(); res.destroy(); } });
      res.on('end', done);
      res.on('close', done); // stopped early or cut off; only the first answer counts
      res.on('error', done);
    });
    req.on('error', () => resolve({ title: rawUrl, favicon: '' }));
    req.on('timeout', () => { req.destroy(); resolve({ title: rawUrl, favicon: '' }); });
  } catch {
    resolve({ title: rawUrl, favicon: '' });
  }
});

const isWebUrl = (url) => {
  try { return ['http:', 'https:'].includes(new URL(url).protocol); } catch { return false; }
};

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
  if (!isWebUrl(url)) return res.status(400).json({ message: 'A valid http(s) URL is required' });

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
  const { url, description, tags } = req.body;
  if (url !== undefined && !isWebUrl(url)) return res.status(400).json({ message: 'A valid http(s) URL is required' });
  let title = req.body.title?.trim();
  if (url && !title) title = (await fetchMeta(url)).title;
  const { rows } = await pool.query(
    `UPDATE bookmarks SET url=COALESCE($1,url),title=COALESCE($2,title),description=$3,tags=$4,favicon=COALESCE($5,favicon)
     WHERE id=$6 AND user_id=$7 RETURNING *`,
    [url ?? null, title || null, description||'', tags||[], url ? `${new URL(url).origin}/favicon.ico` : null, req.params.id, req.user.userId]
  );
  if (!rows[0]) return res.status(404).json({ message: 'Not found' });
  res.json({ bookmark: rows[0] });
};

exports.remove = async (req, res) => {
  await pool.query('DELETE FROM bookmarks WHERE id=$1 AND user_id=$2', [req.params.id, req.user.userId]);
  res.json({ success: true });
};

module.exports = wrapAll(exports);
