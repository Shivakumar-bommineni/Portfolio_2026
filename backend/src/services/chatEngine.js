/**
 * Answers visitor questions strictly from the knowledge base (see knowledgeService).
 * No LLM needed: intent routing for common questions + relevance search for the rest.
 */

const STOP = new Set(('a an the and or but if of to in on at by for with from as is are was were be been being do does did ' +
  'can could would should will shall may might must i you he she it we they his her him their them this that these those ' +
  'what which who whom whose when where why how tell me about give show any some also very more most much many ' +
  'please know shivakumar shiva').split(' '));

const stem = (w) => {
  if (w.length > 5 && w.endsWith('ing')) return w.slice(0, -3);
  if (w.length > 4 && w.endsWith('ies')) return `${w.slice(0, -3)}y`;
  if (w.length > 4 && w.endsWith('ed')) return w.slice(0, -2);
  if (w.length > 3 && w.endsWith('s') && !w.endsWith('ss')) return w.slice(0, -1);
  return w;
};

const tokenize = (text) =>
  String(text || '')
    .toLowerCase()
    .replace(/['’](s|m|re|ve|ll|d|t)\b/g, '') // "Shivakumar's" → "shivakumar"
    .replace(/\.js\b/g, '')
    .replace(/\b(node|react|next|express|vue|angular|nest)\s?js\b/g, '$1') // "nodejs", "node js"
    .replace(/\bpostgres\b/g, 'postgresql')
    .replace(/\b(html|css)\d\b/g, '$1')
    .replace(/[^a-z0-9#+\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w && !STOP.has(w))
    .map(stem);

const cut = (t, n = 240) => (t.length > n ? `${t.slice(0, n).replace(/\s+\S*$/, '')}…` : t);
// "Internal Project: HRMIS | x | y" → "HRMIS"
const cleanTitle = (t) => String(t || '').replace(/^(internal\s+)?project:\s*/i, '').split('|')[0].trim();
const bullets = (arr) => arr.map((x) => `* ${x}`).join('\n');

/* ── retrieval index ───────────────────────────────────────────────────── */
function buildDocs(kb) {
  const docs = [];
  const add = (section, title, text, answer) =>
    docs.push({ section, title, text, answer: answer || text, tokens: new Set(tokenize(`${title} ${text}`)), titleTokens: new Set(tokenize(title)) });

  add('Summary', 'summary overview profile', kb.summary);
  kb.about.forEach((a, i) => add('About', 'about', a));
  kb.skills.forEach((r) => add('Skills', r.label, r.value, `**${r.label}:** ${r.value}`));
  kb.experience.forEach((e) => {
    const head = [e.role, e.company, e.location].filter(Boolean).join(' | ');
    add('Experience', `${e.role} ${e.company} ${e.dates}`, e.bullets.join(' '), `**${head}** (${e.dates})${e.bullets.length ? `\n${bullets(e.bullets.map((b) => cut(b, 260)))}` : ''}`);
    e.projects.forEach((p) => {
      add('Project', p.title, `${p.intro} ${p.bullets.join(' ')}`,
        `**${cleanTitle(p.title)}** (${e.company})${p.intro ? `\n${p.intro}` : ''}\n${bullets(p.bullets.map((b) => cut(b, 260)))}`);
    });
    e.bullets.forEach((b) => add('Experience', `${e.role} ${e.company}`, b, `At **${e.company}**: ${b}`));
  });
  kb.projects.forEach((p) => add('Project', p.name, `${p.desc} ${p.tech}`, `**${p.name}**\n${p.desc}${p.tech ? `\n*Tech:* ${p.tech}` : ''}${p.link ? `\n${p.link}` : ''}`));
  kb.education.forEach((e) => add('Education', `${e.degree} ${e.school}`, `${e.dates} ${e.grade}`, `**${e.degree}** — ${e.school} (${e.dates})${e.grade ? `, ${e.grade}` : ''}`));
  kb.certifications.forEach((c) => add('Certification', 'certification', c, c));
  return docs;
}

function search(docs, query, limit = 3) {
  const q = [...new Set(tokenize(query))];
  if (!q.length) return [];
  const N = docs.length;
  const idf = (t) => Math.log(1 + N / (1 + docs.filter((d) => d.tokens.has(t)).length));
  const scored = docs
    .map((d) => {
      let score = 0;
      q.forEach((t) => { if (d.tokens.has(t)) score += idf(t) * (d.titleTokens.has(t) ? 1.6 : 1); });
      return { d, score };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score);
  return scored.slice(0, limit);
}

/* ── "does he know X?" ─────────────────────────────────────────────────── */
const LEVELS = /^(beginner|intermediate|advanced|expert)$/i;
// Words around a skill that ask nothing else: "is he good at …", "experience with …"
const AROUND_SKILL = new Set(tokenize('have has had good great experience experienced work working worked use used using familiar skill skilled ' +
  'proficient strong knowledge comfortable expertise expert professional level developer development code coding write into also well technology'));

/** The skills named in the question, and whether it asks about anything else. */
function findSkills(kb, query) {
  const q = new Set(tokenize(query));
  const found = [];
  kb.skills.forEach((row) => row.value.split(/[,;](?![^(]*\))/).map((x) => x.trim()).filter(Boolean).forEach((name) => {
    // "PostgreSQL (Npgsql)" and "Git/GitHub" can be asked for by either name
    const words = name.split(/[()/,]/).map((x) => x.trim()).filter((x) => x && !LEVELS.test(x)).map(tokenize)
      .filter((t) => t.length && t.every((w) => q.has(w)));
    if (words.length) found.push({ name: name.replace(/\s*\((beginner|intermediate|advanced|expert)\)$/i, ''), label: row.label, tokens: words.flat() });
  }));
  const named = new Set(found.flatMap((f) => f.tokens));
  return { found, onlySkills: [...q].every((w) => named.has(w) || AROUND_SKILL.has(w)) };
}

function skillAnswer(kb, docs, found) {
  const tokens = new Set(found.flatMap((f) => f.tokens));
  const names = [...new Map(found.map((f) => [f.name.toLowerCase(), `**${f.name}** (${f.label})`])).values()];
  const usedIn = [...new Set(docs
    .filter((d) => d.section === 'Project' && [...tokens].some((t) => d.tokens.has(t)))
    .map((d) => cleanTitle(d.title)))].slice(0, 4);
  return `Yes, ${kb.name} works with ${names.join(', ')}.${usedIn.length ? `\n\n**Used in:**\n${bullets(usedIn)}` : ''}`;
}

/* ── composed answers ──────────────────────────────────────────────────── */
const A = {
  about: (kb) => `${kb.summary}\n\n* **Role:** ${kb.title}\n${kb.location ? `* **Location:** ${kb.location}\n` : ''}${kb.availability ? `* **Availability:** ${kb.availability}\n` : ''}\nAsk about his **projects**, **skills**, **experience** or **how to contact him**.`,

  skills: (kb) => `**Technical skills of ${kb.name}:**\n\n${bullets(kb.skills.map((r) => `**${r.label}:** ${r.value}`))}`,

  projects: (kb) => {
    const out = [];
    kb.experience.forEach((e) => e.projects.forEach((p) => {
      const first = p.intro || p.bullets[0] || '';
      out.push(`**${cleanTitle(p.title)}** (${e.company}) — ${cut(first, 230)}`);
    }));
    kb.projects.forEach((p) => out.push(`**${p.name}** — ${cut(p.desc, 230)}${p.tech ? ` *(${p.tech})*` : ''}`));
    if (!out.length) return null;
    return `**Key projects by ${kb.name}:**\n\n${bullets(out)}\n\nAsk about any one of them (e.g. *"Tell me about the LMS"*) for details.`;
  },

  experience: (kb) => {
    if (!kb.experience.length) return null;
    return `**Professional experience:**\n\n${kb.experience.map((e) => {
      const projs = e.projects.map((p) => cleanTitle(p.title));
      return `* **${[e.role, e.company].filter(Boolean).join(' at ')}** (${e.dates}${e.location ? `, ${e.location}` : ''})${projs.length ? `\n  Projects: ${projs.join('; ')}` : ''}${!projs.length && e.bullets[0] ? `\n  ${cut(e.bullets[0], 200)}` : ''}`;
    }).join('\n')}`;
  },

  education: (kb) => (kb.education.length
    ? `**Education:**\n\n${bullets(kb.education.map((e) => `**${e.degree}** — ${e.school} (${e.dates})${e.grade ? `, ${e.grade}` : ''}`))}`
    : null),

  certs: (kb) => (kb.certifications.length ? `**Certifications:**\n\n${bullets(kb.certifications)}` : null),

  contact: (kb) => {
    const l = [];
    if (kb.email) l.push(`**Email:** ${kb.email}`);
    if (kb.linkedin) l.push(`**LinkedIn:** ${kb.linkedin}`);
    if (kb.github) l.push(`**GitHub:** ${kb.github}`);
    l.push('**Contact form:** use the Contact section at the bottom of this page.');
    return `**How to reach ${kb.name}:**\n\n${bullets(l)}`;
  },

  availability: (kb) => `${kb.availability ? `**Status:** ${kb.availability}\n\n` : ''}${kb.name} is open to full-time roles, contracts and freelance work${kb.location ? `, based in ${kb.location}` : ''}. Reach out via the Contact section or by email${kb.email ? ` (${kb.email})` : ''}.`,
};

const years = (kb) => {
  const m = kb.summary.match(/[^.]*\b\d+(\.\d+)?\+?\s*years?\b[^.]*\./i);
  if (!m) return A.experience(kb);
  return `${cut(m[0].trim(), 230)}\n\n${A.experience(kb) || ''}`.trim();
};

const INTENTS = [
  ['years', /\b(how (many|long)|years? of|total experience)\b.*\b(years?|experience)\b|\byears? of experience\b/i],
  ['greet', /^\s*(hi|hello|hey|hii|good (morning|afternoon|evening))\b/i],
  ['availability', /\b(available|availability|open to|relocat\w*|remote|notice period|looking for|opportunit\w*|hire|hiring|recruit\w*)\b/i],
  ['contact', /\b(contact|reach|e-?mail|mail|linkedin|github|connect|message him|get in touch)\b/i],
  ['certs', /\b(certif\w*|course|courses|training)\b/i],
  ['education', /\b(education|degree|college|universit\w*|mca|b\.?sc|study|studied|cgpa|gpa|qualification\w*|graduat\w*)\b/i],
  ['skills', /\b(skills?|technolog\w*|tech stack|stack|languages?|tools?|frameworks?|expertise)\b/i],
  ['projects', /\b(projects?|built|developed|portfolio work|works? done|applications? (he|has))\b/i],
  ['experience', /\b(experience|compan(y|ies)|employer|worked|work history|career|jobs?|roles?|years)\b/i],
  ['about', /\b(who is|about (him|shiva\w*)|introduc\w*|bio|summary|overview|yourself)\b/i],
];

const GREETING = (kb) => `Hi! I'm ${kb.name}'s portfolio assistant. Ask me about his **projects**, **skills**, **experience**, **education** or **how to contact him**.`;

const FALLBACK = (kb) => `I can only answer questions about ${kb.name} — I couldn't find that in his resume or portfolio.\n\nTry asking about his **projects**, **skills**, **experience**, **education**, or **how to contact him**.`;

function answer(kb, query) {
  const q = String(query || '').trim();
  const docs = buildDocs(kb);

  // A question naming something specific (e.g. "SCORM", "HRMS", "BookMyOT") → relevance search first.
  const hits = search(docs, q, 3);
  const intent = INTENTS.find(([, re]) => re.test(q))?.[0];

  const { found, onlySkills } = findSkills(kb, q);
  if (found.length && onlySkills && !['projects', 'years', 'contact'].includes(intent)) return skillAnswer(kb, docs, found);

  // If an intent matched, but the question also carries a distinctive term that hits a doc, prefer detail.
  const specific = hits.length && hits[0].score >= 2.4;
  const generic = ['years', 'skills', 'projects', 'experience', 'about', 'greet', 'contact', 'availability'];
  const wordCount = tokenize(q).length;
  const wantsDetail = specific && wordCount >= 1 && !(intent && generic.includes(intent) && wordCount <= 2);

  if (intent && !wantsDetail) {
    const out = intent === 'greet' ? GREETING(kb) : intent === 'years' ? years(kb) : A[intent === 'certs' ? 'certs' : intent](kb);
    if (out) return out;
  }

  if (hits.length && hits[0].score >= 1.2) {
    const seen = new Set();
    const parts = [];
    hits.forEach(({ d }) => {
      if (parts.length >= 3 || seen.has(d.answer)) return;
      seen.add(d.answer);
      parts.push(d.answer);
    });
    return parts.join('\n\n');
  }

  if (intent) {
    const out = intent === 'greet' ? GREETING(kb) : intent === 'years' ? years(kb) : A[intent === 'certs' ? 'certs' : intent](kb);
    if (out) return out;
  }
  // Common skills appear everywhere, so they score low above; never deny one that is on the resume
  if (found.length) return `${skillAnswer(kb, docs, found)}\n\nI couldn't find the rest of your question in his resume or portfolio.`;
  return FALLBACK(kb);
}

module.exports = { answer, buildDocs, search };
