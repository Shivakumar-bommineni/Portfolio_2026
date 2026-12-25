const { pool } = require('../config/database');
const { wrapAll } = require('./asyncHandler');

/*
 * Controllers for a simple list that belongs to the signed-in user: getAll, getOne, create, update, remove.
 *   ownedList({ table: 'snippets', one: 'snippet', many: 'snippets', order: 'updated_at DESC', fields: { title: text('Title', 200, { required: true }) } })
 * `fields` are the only columns a request can change. Each field turns the sent value into what is stored, or
 * throws BadValue with a message for the person at the screen.
 */
class BadValue extends Error {}

const text = (label, max, { required = false } = {}) => ({
  read: (v) => {
    const value = typeof v === 'string' ? v.trim() : '';
    if (required && !value) throw new BadValue(`${label} is required.`);
    if (value.length > max) throw new BadValue(`${label} is too long (${max} characters at most).`);
    return value;
  },
});

const choice = (label, options) => ({
  read: (v) => {
    if (v === undefined || v === null || v === '') return options[0];
    if (!options.includes(v)) throw new BadValue(`${label} is not valid.`);
    return v;
  },
});

const isDay = (v) => /^\d{4}-\d\d-\d\d$/.test(v) && !Number.isNaN(Date.parse(v)) && new Date(v).toISOString().startsWith(v);

/** A day as 2026-12-31. Sent back as text too, because the driver would turn it into a time that can move by a day. */
const day = (label) => ({
  select: (column) => `to_char(${column}, 'YYYY-MM-DD') AS ${column}`,
  read: (v) => {
    if (!v) return null;
    if (typeof v !== 'string' || !isDay(v)) throw new BadValue(`${label} is not a valid date.`);
    return v;
  },
});

const moment = (label) => ({
  read: (v) => {
    if (!v) return null;
    const date = new Date(v);
    if (typeof v !== 'string' || Number.isNaN(date.getTime()) || date.getFullYear() < 2000 || date.getFullYear() > 2100) throw new BadValue(`${label} is not a valid time.`);
    return date.toISOString();
  },
});

const webLink = (label) => ({
  read: (v) => {
    const value = typeof v === 'string' ? v.trim() : '';
    if (!value) return '';
    let url = null;
    try { url = new URL(value); } catch { /* handled below */ }
    if (!url || !['http:', 'https:'].includes(url.protocol) || value.length > 2000) throw new BadValue(`${label} must start with https:// or http://.`);
    return value;
  },
});

const tags = () => ({
  read: (v) => [...new Set((Array.isArray(v) ? v : []).filter((t) => typeof t === 'string').map((t) => t.trim().slice(0, 40)).filter(Boolean))].slice(0, 20),
});

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const id = (label) => ({
  read: (v) => {
    if (!v) return null;
    if (!UUID.test(v)) throw new BadValue(`${label} is not valid.`);
    return v;
  },
});

const json = (label) => ({
  read: (v) => {
    if (!v || typeof v !== 'object' || Array.isArray(v)) throw new BadValue(`${label} is not valid.`);
    return JSON.stringify(v);
  },
});

/**
 *   listed    columns shown by getAll when not all of them (large ones are left for getOne)
 *   prepare   async (row, userId) => changes the row before it is saved, may throw BadValue
 */
const ownedList = ({ table, one, many, order, fields, listed, prepare }) => {
  const names = Object.keys(fields);
  const show = (column) => (fields[column]?.select ? fields[column].select(column) : column);
  const always = ['id', 'created_at', 'updated_at'];
  const full = [...always, ...names].map(show).join(', ');
  const short = listed ? [...always, ...listed].map(show).join(', ') : full;

  const read = async (body, userId) => {
    const row = Object.fromEntries(names.map((n) => [n, fields[n].read(body?.[n])]));
    if (prepare) await prepare(row, userId);
    return row;
  };
  const answerBadValues = (fn) => async (req, res) => {
    try { await fn(req, res); } catch (err) {
      if (!(err instanceof BadValue)) throw err;
      res.status(400).json({ success: false, message: err.message });
    }
  };
  const missing = (res) => res.status(404).json({ success: false, message: 'This no longer exists.' });

  return wrapAll({
    getAll: async (req, res) => {
      const { rows } = await pool.query(`SELECT ${short} FROM ${table} WHERE user_id = $1 ORDER BY ${order}`, [req.user.userId]);
      res.json({ success: true, [many]: rows });
    },
    getOne: async (req, res) => {
      if (!UUID.test(req.params.id)) return missing(res);
      const { rows } = await pool.query(`SELECT ${full} FROM ${table} WHERE id = $1 AND user_id = $2`, [req.params.id, req.user.userId]);
      return rows[0] ? res.json({ success: true, [one]: rows[0] }) : missing(res);
    },
    create: answerBadValues(async (req, res) => {
      const row = await read(req.body, req.user.userId);
      const { rows } = await pool.query(
        `INSERT INTO ${table} (user_id, ${names.join(', ')}) VALUES ($1, ${names.map((_, i) => `$${i + 2}`).join(', ')}) RETURNING ${short}`,
        [req.user.userId, ...names.map((n) => row[n])]
      );
      res.status(201).json({ success: true, [one]: rows[0] });
    }),
    update: answerBadValues(async (req, res) => {
      if (!UUID.test(req.params.id)) return missing(res);
      const row = await read(req.body, req.user.userId);
      const { rows } = await pool.query(
        `UPDATE ${table} SET ${names.map((n, i) => `${n} = $${i + 3}`).join(', ')}, updated_at = NOW() WHERE id = $1 AND user_id = $2 RETURNING ${short}`,
        [req.params.id, req.user.userId, ...names.map((n) => row[n])]
      );
      return rows[0] ? res.json({ success: true, [one]: rows[0] }) : missing(res);
    }),
    remove: async (req, res) => {
      if (UUID.test(req.params.id)) await pool.query(`DELETE FROM ${table} WHERE id = $1 AND user_id = $2`, [req.params.id, req.user.userId]);
      res.json({ success: true });
    },
  });
};

module.exports = { ownedList, BadValue, isDay, text, choice, day, moment, webLink, tags, id, json };
