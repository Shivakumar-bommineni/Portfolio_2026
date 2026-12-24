/**
 * Knowledge base for the portfolio chatbot.
 *
 * Source of truth = the owner's saved Resume + Portfolio config (super_admin user).
 * Edit either in the dashboard and the chatbot answers change on its own — no code or
 * data-file edits. data/ownerProfile.js is only a fallback for fields that are still empty.
 *
 * Privacy: the phone number is never put into the knowledge base.
 */
const { pool } = require('../config/database');
const { SHIVAKUMAR_DATA } = require('../data/ownerProfile');

const TTL_MS = 5 * 60 * 1000;
let cache = null; // { at, kb }

const s = (v) => (typeof v === 'string' ? v.trim() : '');
const list = (v) => (Array.isArray(v) ? v : []);
const clean = (arr) => list(arr).map(s).filter(Boolean);

/* ── 1. fallback from the static data file ─────────────────────────────── */
function fromStatic() {
  const d = SHIVAKUMAR_DATA;
  const lab = { frontend: 'Frontend', backend: 'Backend', database: 'Databases', devOps: 'DevOps & Cloud', tools: 'Tools' };
  return {
    name: d.personal.name,
    title: d.personal.title,
    location: d.personal.location,
    email: '',
    linkedin: '',
    github: '', // not guessed — comes from resume / portfolio contact settings
    availability: d.personal.availability,
    summary: d.bio.replace(/\s+/g, ' ').trim(),
    about: [],
    skills: Object.entries(d.skills).map(([k, v]) => ({ label: lab[k] || k, value: v.join(', ') })),
    experience: d.experience.map((e) => ({
      role: e.role, company: e.company, location: e.location, dates: e.duration,
      bullets: [e.description.replace(/\s+/g, ' ').trim()], projects: [],
    })),
    projects: d.projects.map((p) => ({ name: p.name, desc: p.description, tech: p.tech.join(', '), link: '' })),
    education: [],
    certifications: [],
    contactNote: d.contact.howToReach,
  };
}

/* ── 2. layer portfolio config, then resume, over the fallback ─────────── */
function applyPortfolio(kb, cfg) {
  if (!cfg || typeof cfg !== 'object') return;
  const h = cfg.hero || {};
  if (s(h.name)) kb.name = s(h.name);
  if (s(h.title)) kb.title = s(h.title);
  if (s(h.eyebrow)) kb.availability = s(h.eyebrow);
  if (s(h.bio)) kb.summary = s(h.bio);

  const paras = clean(cfg.about?.paragraphs);
  if (paras.length) kb.about = paras;
  const hl = list(cfg.about?.highlights).filter((x) => x && (x.title || x.desc));
  if (hl.length) kb.about = [...kb.about, ...hl.map((x) => `${s(x.title)}: ${s(x.desc)}`)];

  const sk = list(cfg.skills).filter((x) => x && s(x.name));
  if (sk.length) {
    const by = {};
    sk.forEach((x) => { (by[s(x.cat) || 'Other'] ||= []).push(s(x.name) + (x.level ? ` (${s(x.level)})` : '')); });
    kb.skills = Object.entries(by).map(([label, items]) => ({ label, value: items.join(', ') }));
  }

  const ex = list(cfg.experience).filter((x) => x && (x.company || x.role));
  if (ex.length) {
    kb.experience = ex.map((x) => ({
      role: s(x.role), company: s(x.company), location: s(x.location),
      dates: [s(x.startDate), s(x.endDate)].filter(Boolean).join(' – '),
      bullets: clean(x.bullets), projects: [],
    }));
  }

  const pr = list(cfg.projects).filter((x) => x && s(x.title));
  if (pr.length) {
    kb.projects = pr.map((x) => ({
      name: s(x.title), desc: s(x.desc), tech: clean(x.tags).join(', '),
      link: [s(x.live), s(x.github)].filter((u) => u && u !== '#').join(' · '),
    }));
  }

  const c = cfg.contact || {};
  if (s(c.email)) kb.email = s(c.email);
  if (s(c.linkedin)) kb.linkedin = s(c.linkedin);
  if (s(c.github)) kb.github = s(c.github);
}

function applyResume(kb, r) {
  if (!r || typeof r !== 'object') return;
  const h = r.header || {};
  if (s(h.name)) kb.name = s(h.name);
  if (s(h.title)) kb.title = s(h.title);
  if (s(h.location)) kb.location = s(h.location);
  if (s(h.email)) kb.email = s(h.email);
  if (s(h.linkedin)) kb.linkedin = s(h.linkedin);
  if (s(h.github)) kb.github = s(h.github);
  if (s(r.summary)) kb.summary = s(r.summary);

  // skills: v2 = [{label,value}], v1 = {languages,frameworks,databases,tools}
  let rows = [];
  if (Array.isArray(r.skills)) rows = r.skills.map((x) => ({ label: s(x?.label), value: s(x?.value) }));
  else if (r.skills && typeof r.skills === 'object') {
    rows = Object.entries(r.skills).map(([k, v]) => ({ label: k, value: s(v) }));
  }
  rows = rows.filter((x) => x.label && x.value);
  if (rows.length) kb.skills = rows;

  const exp = list(r.experience).filter((x) => x && (x.company || x.role));
  if (exp.length) {
    kb.experience = exp.map((x) => ({
      role: s(x.role), company: s(x.company), location: s(x.location),
      dates: [s(x.startDate), s(x.endDate)].filter(Boolean).join(' – '),
      bullets: clean(x.bullets),
      projects: list(x.projects)
        .map((p) => ({ title: s(p?.title), intro: s(p?.intro), bullets: clean(p?.bullets) }))
        .filter((p) => p.title || p.bullets.length),
    }));
  }

  const edu = list(r.education).filter((x) => x && (x.degree || x.school));
  if (edu.length) {
    kb.education = edu.map((x) => ({
      degree: s(x.degree), school: s(x.school),
      dates: [s(x.startDate), s(x.endDate)].filter(Boolean).join(' – '),
      grade: s(x.grade) || (x.gpa ? `GPA: ${s(String(x.gpa))}` : ''),
    }));
  }
  const certs = clean(r.certifications);
  if (certs.length) kb.certifications = certs;

  // resume "extra projects" supplement portfolio projects (matched by name)
  const extra = list(r.projects).filter((x) => x && s(x.name));
  extra.forEach((x) => {
    if (!kb.projects.some((p) => p.name.toLowerCase() === s(x.name).toLowerCase())) {
      kb.projects.push({ name: s(x.name), desc: s(x.desc), tech: s(x.tech), link: s(x.link) });
    }
  });
}

/* ── 3. text for the LLM prompt (used only when Ollama is reachable) ───── */
function toPromptText(kb) {
  const L = [];
  L.push(`Name: ${kb.name}`, `Title: ${kb.title}`);
  if (kb.location) L.push(`Location: ${kb.location}`);
  if (kb.availability) L.push(`Availability: ${kb.availability}`);
  if (kb.email) L.push(`Email: ${kb.email}`);
  if (kb.linkedin) L.push(`LinkedIn: ${kb.linkedin}`);
  if (kb.github) L.push(`GitHub: ${kb.github}`);
  L.push('', `SUMMARY: ${kb.summary}`);
  if (kb.about.length) L.push('', 'ABOUT:', ...kb.about.map((a) => `- ${a}`));
  L.push('', 'SKILLS:', ...kb.skills.map((x) => `- ${x.label}: ${x.value}`));
  L.push('', 'EXPERIENCE:');
  kb.experience.forEach((e) => {
    L.push(`* ${[e.role, e.company, e.location].filter(Boolean).join(' | ')} (${e.dates})`);
    e.bullets.forEach((b) => L.push(`  - ${b}`));
    e.projects.forEach((p) => {
      L.push(`  > ${p.title}${p.intro ? ` — ${p.intro}` : ''}`);
      p.bullets.forEach((b) => L.push(`    - ${b}`));
    });
  });
  if (kb.projects.length) {
    L.push('', 'PORTFOLIO PROJECTS:');
    kb.projects.forEach((p) => L.push(`- ${p.name}: ${p.desc}${p.tech ? ` [Tech: ${p.tech}]` : ''}${p.link ? ` (${p.link})` : ''}`));
  }
  if (kb.education.length) {
    L.push('', 'EDUCATION:', ...kb.education.map((e) => `- ${e.degree}, ${e.school} (${e.dates}) ${e.grade}`));
  }
  if (kb.certifications.length) L.push('', 'CERTIFICATIONS:', ...kb.certifications.map((c) => `- ${c}`));
  return L.join('\n');
}

function buildKnowledge(resume, portfolio) {
  const kb = fromStatic();
  applyPortfolio(kb, portfolio);
  applyResume(kb, resume);
  kb.promptText = toPromptText(kb);
  return kb;
}

async function loadOwnerData(table, col) {
  const { rows } = await pool.query(
    `SELECT t.${col} AS d FROM ${table} t
       JOIN users u ON u.id = t.user_id
      WHERE u.role = 'super_admin' AND u.is_active = TRUE
      ORDER BY t.updated_at DESC LIMIT 1`
  );
  return rows[0]?.d || null;
}

async function getKnowledge() {
  if (cache && Date.now() - cache.at < TTL_MS) return cache.kb;
  let resume = null;
  let portfolio = null;
  try {
    [resume, portfolio] = await Promise.all([
      loadOwnerData('resume_data', 'data'),
      loadOwnerData('portfolio_config', 'config'),
    ]);
  } catch (err) {
    console.warn('knowledgeService: DB unavailable, using fallback data:', err.message);
    if (cache) return cache.kb; // stale is better than the static file
  }
  const kb = buildKnowledge(resume, portfolio);
  cache = { at: Date.now(), kb };
  return kb;
}

/** Call after the owner saves resume / portfolio so the next chat question sees the change. */
function invalidateKnowledge() {
  cache = null;
}

module.exports = { getKnowledge, invalidateKnowledge, buildKnowledge };
