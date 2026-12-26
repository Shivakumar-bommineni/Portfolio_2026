// Keeps the openings in the database, so the page answers at once and the career pages are asked only a few times a day.
const { pool } = require('../config/database');
const { readAllSources } = require('./jobSources');

const FRESH_MS = 6 * 60 * 60 * 1000;
const WAIT_MS = 10 * 60 * 1000; // between two tries

let running = null;
let lastTry = 0;

const save = async ({ jobs, failed }) => {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    // A company that did not answer keeps what it had before
    await client.query("DELETE FROM job_feed WHERE NOT (company = ANY($1::text[]) OR (source = 'himalayas' AND 'Himalayas' = ANY($1::text[])))", [failed]);
    await client.query(
      `INSERT INTO job_feed (id, source, company, title, location, url, posted, description)
       SELECT id, source, company, title, location, url, posted, description FROM jsonb_populate_recordset(NULL::job_feed, $1::jsonb)
       ON CONFLICT (id) DO NOTHING`, [JSON.stringify(jobs)]);
    await client.query(
      'INSERT INTO job_feed_state (id, fetched_at, failed) VALUES (1, NOW(), $1) ON CONFLICT (id) DO UPDATE SET fetched_at = NOW(), failed = $1', [failed]);
    await client.query('COMMIT');
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    throw err;
  } finally {
    client.release();
  }
};

/** Reads the career pages in the background. Callers at the same time share one run. */
const refresh = () => {
  if (running) return true;
  if (Date.now() - lastTry < WAIT_MS) return false;
  lastTry = Date.now();
  running = (async () => {
    const result = await readAllSources();
    if (result.failed.length === result.sources) throw new Error('no source answered');
    await save(result);
  })().catch((err) => console.error('[Jobs] not refreshed:', err.message)).finally(() => { running = null; });
  return true;
};

/** What is stored now. An old or empty list is refreshed behind it. */
const readFeed = async () => {
  const [{ rows: jobs }, { rows: [state] }] = await Promise.all([
    pool.query('SELECT * FROM job_feed'), pool.query('SELECT fetched_at, failed FROM job_feed_state WHERE id = 1'),
  ]);
  if (!state || Date.now() - state.fetched_at.getTime() > FRESH_MS) refresh();
  return { jobs, fetchedAt: state?.fetched_at || null, failed: state?.failed || [], refreshing: Boolean(running) };
};

module.exports = { readFeed, refresh };
