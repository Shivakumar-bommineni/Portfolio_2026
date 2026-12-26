const { pool } = require('../config/database');
const { SHIVAKUMAR_DATA } = require('../data/ownerProfile');
const { readFeed, refresh } = require('../services/jobFeedService');
const { skillsIn, matchJob } = require('../services/jobMatch');
const { wrapAll } = require('../utils/asyncHandler');

const ANSWERS = ['years', 'notice', 'current_ctc', 'expected_ctc', 'relocate', 'location'];
const text = (v) => (typeof v === 'string' ? v : '');
const strings = (v) => (typeof v === 'string' ? [v] : v && typeof v === 'object' ? Object.values(v).flatMap(strings) : []);

/** The address that opens the application form itself. Where a system has none, the job page has the Apply button. */
const formUrl = (job) => {
  const [source, slug, ext] = job.id.split(':');
  if (source === 'greenhouse') return `https://job-boards.greenhouse.io/embed/job_app?for=${encodeURIComponent(slug)}&token=${encodeURIComponent(ext)}`;
  if (source === 'lever') return `${job.url.replace(/\/$/, '')}/apply`;
  if (source === 'ashby') return `${job.url.replace(/\/$/, '')}/application`;
  return job.url;
};

/** An address the post itself gives for resumes. Addresses for accessibility, privacy or scam reports are not for applying. */
const applyEmail = (text) => {
  for (const m of String(text).matchAll(/[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g)) {
    const before = text.slice(Math.max(0, m.index - 160), m.index);
    if (/accommodat|disabilit|privacy|scam|fraud|suspicious|not legitimate/i.test(before)) continue;
    if (/\b(send|e-?mail|mail|share|submit|forward|drop)\b[^.!?]{0,80}\b(resume|cv|application|profile)\b|\b(resume|cv)\b[^.!?]{0,60}\bto\b|\bto apply\b/i.test(before)) return m[0];
  }
  return null;
};

/** Career pages often list one opening several times. The newest one is kept. */
const unique = (jobs) => {
  const seen = new Map();
  for (const job of [...jobs].sort((a, b) => (b.posted || 0) - (a.posted || 0) || a.id.localeCompare(b.id))) {
    const key = `${job.company}|${job.title}|${job.location}`.toLowerCase();
    if (!seen.has(key)) seen.set(key, job);
  }
  return [...seen.values()];
};

/** Who is applying: from the saved resume, else the built-in facts. */
const readOwner = async (userId) => {
  const [{ rows: [resume] }, { rows: [saved] }, { rows: [account] }, { rows: [site] }] = await Promise.all([
    pool.query('SELECT data FROM resume_data WHERE user_id = $1', [userId]),
    pool.query('SELECT data FROM job_answers WHERE user_id = $1', [userId]),
    pool.query('SELECT full_name, email FROM users WHERE id = $1', [userId]),
    pool.query('SELECT config FROM portfolio_config WHERE user_id = $1', [userId]),
  ]);
  const data = resume?.data?.summary ? resume.data : SHIVAKUMAR_DATA;
  const header = data.header || data.personal || {};
  const answers = saved?.data || {};
  const years = Number(answers.years) || Number(text(data.summary).match(/(\d+(?:\.\d+)?)\s*\+?\s*years/i)?.[1]) || 1.8; // as on the owner's resume
  // The skill list counts most; experience, projects and the portfolio show what else the owner has worked with
  const listed = skillsIn(strings(data.skills).join(', '));
  const shown = skillsIn(strings([data, site?.config, SHIVAKUMAR_DATA]).join(', '));
  return {
    listed,
    skills: [...new Set([...listed, ...shown])],
    years,
    answers,
    details: {
      name: text(header.name) || account.full_name, email: /@/.test(header.email) ? header.email : account.email, phone: text(header.phone), location: text(header.location),
      linkedin: text(header.linkedin), github: text(header.github), website: text(header.website), summary: text(data.summary || data.bio),
    },
  };
};

const find = async (id) => (await pool.query('SELECT * FROM job_feed WHERE id = $1', [String(id).slice(0, 200)])).rows[0];
const missing = (res) => res.status(404).json({ success: false, message: 'This opening is not listed any more.' });

/** The questions of the company's own form, when its system publishes them (Greenhouse does). */
const questionsOf = async (job) => {
  const [source, slug, ext] = job.id.split(':');
  if (source !== 'greenhouse') return [];
  try {
    const res = await fetch(`https://boards-api.greenhouse.io/v1/boards/${encodeURIComponent(slug)}/jobs/${encodeURIComponent(ext)}?questions=true`, { signal: AbortSignal.timeout(8000) });
    if (!res.ok) return [];
    return ((await res.json()).questions || []).slice(0, 40).map((q) => ({ label: String(q.label).slice(0, 300), required: q.required === true }));
  } catch {
    return [];
  }
};

module.exports = wrapAll({
  /** GET /api/job-search */
  getAll: async (req, res) => {
    const owner = await readOwner(req.user.userId);
    const [feed, { rows: hidden }] = await Promise.all([readFeed(), pool.query('SELECT job_id FROM job_hidden WHERE user_id = $1', [req.user.userId])]);
    const gone = new Set(hidden.map((h) => h.job_id));
    const jobs = unique(feed.jobs).map(({ description, ...job }) => ({ ...job, ...matchJob({ ...job, description }, owner), apply_url: formUrl(job), hidden: gone.has(job.id) }))
      .sort((a, b) => b.score - a.score || (b.posted || 0) - (a.posted || 0));
    res.json({ success: true, ...feed, jobs, profile: { skills: owner.skills, listed: owner.listed, years: owner.years, details: owner.details }, answers: owner.answers });
  },

  /** GET /api/job-search/:id */
  getOne: async (req, res) => {
    const job = await find(req.params.id);
    if (!job) return missing(res);
    res.json({ success: true, job, email: applyEmail(job.description), questions: await questionsOf(job) });
  },

  /** POST /api/job-search/refresh */
  refresh: async (req, res) => res.json({ success: true, started: refresh() }),

  /** PUT /api/job-search/:id/hidden { hidden: true } */
  setHidden: async (req, res) => {
    const id = String(req.params.id).slice(0, 200);
    if (req.body?.hidden === false) await pool.query('DELETE FROM job_hidden WHERE user_id = $1 AND job_id = $2', [req.user.userId, id]);
    else await pool.query('INSERT INTO job_hidden (user_id, job_id) VALUES ($1, $2) ON CONFLICT DO NOTHING', [req.user.userId, id]);
    res.json({ success: true });
  },

  /** PUT /api/job-search/answers: what application forms ask and a resume does not say */
  saveAnswers: async (req, res) => {
    const data = Object.fromEntries(ANSWERS.map((k) => [k, text(req.body?.[k]).trim().slice(0, 100)]));
    await pool.query('INSERT INTO job_answers (user_id, data) VALUES ($1, $2) ON CONFLICT (user_id) DO UPDATE SET data = $2', [req.user.userId, JSON.stringify(data)]);
    res.json({ success: true, answers: data });
  },
});
