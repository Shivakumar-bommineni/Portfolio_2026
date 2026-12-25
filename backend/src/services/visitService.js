// Counts visits of the public portfolio. Only daily totals are kept: no address, no name, no path through the site.
const crypto = require('crypto');
const { pool } = require('../config/database');
const { localTime } = require('../utils/localTime');

const KINDS = ['view', 'resume'];
const MAX_SOURCES = 40; // per day; made-up ones beyond that become "Other"
const BOT = /bot|crawl|spider|slurp|preview|headless|lighthouse|monitor|facebookexternalhit|python|curl|wget/i;
const KNOWN = [
  [/(^|\.)linkedin\.com$|^lnkd\.in$|^linkedin$/, 'LinkedIn'], [/(^|\.)google\.[a-z.]+$|^google$/, 'Google'], [/(^|\.)bing\.com$/, 'Bing'],
  [/(^|\.)github\.(com|io)$|^github$/, 'GitHub'], [/(^|\.)naukri\.com$|^naukri$/, 'Naukri'], [/(^|\.)indeed\.[a-z.]+$|^indeed$/, 'Indeed'],
  [/^t\.co$|(^|\.)(twitter|x)\.com$/, 'X'], [/(^|\.)(whatsapp\.com|wa\.me)$|^whatsapp$/, 'WhatsApp'], [/^mail\.|(^|\.)outlook\.|^e?mail$/, 'Email'],
];
const ownHosts = () => [process.env.CLIENT_URL, process.env.FRONTEND_URL].filter(Boolean).map((u) => { try { return new URL(u).hostname; } catch { return ''; } });

/** Where the visitor came from: ?from=resume or ?utm_source=… in the address, otherwise the site with the link. */
const sourceOf = ({ from, referrer }) => {
  let name = typeof from === 'string' ? from.trim().toLowerCase() : '';
  if (!/^[a-z0-9 ._-]{1,40}$/.test(name)) {
    try { name = new URL(referrer).hostname.toLowerCase().replace(/^www\./, ''); } catch { name = ''; }
    if (!/^[a-z0-9.-]{1,80}$/.test(name) || ownHosts().some((h) => h.replace(/^www\./, '') === name)) name = '';
  }
  if (!name) return 'Direct';
  return KNOWN.find(([test]) => test.test(name))?.[1] || name;
};

const deviceOf = (agent) => (/ipad|tablet/i.test(agent) ? 'Tablet' : /mobi|iphone|android/i.test(agent) ? 'Phone' : 'Computer');

/** The same visitor on the same day gives the same mark. It cannot be turned back into an address, and marks are deleted after a day. */
const markOf = (day, ip, agent) => crypto.createHmac('sha256', process.env.JWT_ACCESS_SECRET || 'visits').update(`${day}|${ip}|${agent}`).digest('hex');

const countVisit = async ({ kind, from, referrer, ip, agent }, now = new Date()) => {
  if (!KINDS.includes(kind) || !agent || BOT.test(agent)) return false;
  const { day } = localTime(now);
  let source = sourceOf({ from, referrer });
  const { rows } = await pool.query('SELECT count(DISTINCT source)::int AS n, bool_or(source = $2) AS known FROM site_visits WHERE day = $1', [day, source]);
  if (rows[0].n >= MAX_SOURCES && !rows[0].known) source = 'Other';
  const { rowCount: isNew } = await pool.query('INSERT INTO site_visit_marks (day, kind, mark) VALUES ($1, $2, $3) ON CONFLICT DO NOTHING', [day, kind, markOf(day, ip, agent)]);
  await pool.query(
    `INSERT INTO site_visits (day, kind, source, device, total, people) VALUES ($1, $2, $3, $4, 1, $5)
     ON CONFLICT (day, kind, source, device) DO UPDATE SET total = site_visits.total + 1, people = site_visits.people + $5`,
    [day, kind, source, deviceOf(agent), isNew]);
  if (isNew) await pool.query('DELETE FROM site_visit_marks WHERE day < $1::date - 1', [day]);
  return true;
};

/** Totals of the last `days` days: per day, per source and per device. */
const readVisits = async (days, now = new Date()) => {
  const { day: today } = localTime(now);
  const since = [today, days - 1];
  const group = (column) => pool.query(
    `SELECT ${column} AS name, sum(people)::int AS people FROM site_visits WHERE day > $1::date - $2::int - 1 AND kind = 'view' GROUP BY 1 ORDER BY 2 DESC, 1 LIMIT 10`, since);
  const [perDay, sources, devices, ever] = await Promise.all([
    pool.query(
      `SELECT to_char(d, 'YYYY-MM-DD') AS day, coalesce(sum(v.total) FILTER (WHERE v.kind = 'view'), 0)::int AS views,
         coalesce(sum(v.people) FILTER (WHERE v.kind = 'view'), 0)::int AS people, coalesce(sum(v.total) FILTER (WHERE v.kind = 'resume'), 0)::int AS resumes
       FROM generate_series($1::date - $2::int, $1::date, interval '1 day') d LEFT JOIN site_visits v ON v.day = d::date GROUP BY d ORDER BY d`, since),
    group('source'), group('device'),
    pool.query(`SELECT to_char(min(day), 'YYYY-MM-DD') AS since, coalesce(sum(total) FILTER (WHERE kind = 'view'), 0)::int AS views,
      coalesce(sum(total) FILTER (WHERE kind = 'resume'), 0)::int AS resumes FROM site_visits`),
  ]);
  return { days: perDay.rows, sources: sources.rows, devices: devices.rows, ever: ever.rows[0] };
};

module.exports = { countVisit, readVisits, sourceOf };
