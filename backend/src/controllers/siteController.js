const { pool } = require('../config/database');
const { isMailConfigured } = require('../services/mailService');
const { countVisit, readVisits } = require('../services/visitService');
const { visitorIp } = require('../utils/visitorIp');
const { wrapAll } = require('../utils/asyncHandler');

const PERIODS = [7, 30, 90];

module.exports = wrapAll({
  /** POST /api/site/visit { kind: 'view' | 'resume', from, referrer }, sent by the public portfolio */
  visit: async (req, res) => {
    res.status(204).end(); // the visitor never waits for this
    const { kind, from, referrer } = req.body || {};
    await countVisit({ kind, from, referrer, ip: visitorIp(req), agent: String(req.headers['user-agent'] || '') })
      .catch((err) => console.error('[Visits] not counted:', err.message));
  },

  /** GET /api/site/visits?days=30 */
  visits: async (req, res) => {
    const days = PERIODS.includes(Number(req.query.days)) ? Number(req.query.days) : 30;
    res.json({ success: true, ...(await readVisits(days)) });
  },

  /** GET /api/site/status */
  status: async (req, res) => {
    const start = Date.now();
    const database = await pool.query('SELECT 1').then(() => true, () => false);
    res.json({
      success: true, database, databaseMs: Date.now() - start,
      startedAt: new Date(Date.now() - process.uptime() * 1000).toISOString(),
      commit: (process.env.RENDER_GIT_COMMIT || '').slice(0, 7), // set by Render
      email: isMailConfigured(),
    });
  },
});
