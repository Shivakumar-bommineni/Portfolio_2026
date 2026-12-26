// Prepares the resume for one job by putting what that job asks for first. It only changes the order:
// no skill, line or claim is added or removed, so nothing in the result is new or untrue.
const PATTERNS = {
  React: /\breact(\.?js)?\b(?!\s+native)/i, 'Next.js': /\bnext\.?js\b/i, 'Node.js': /\bnode(\.?js)?\b/i, Express: /\bexpress(\.?js)?\b/i,
  Vue: /\bvue(\.?js)?\b|\bnuxt/i, 'REST APIs': /\brest(ful)?\b/i, PostgreSQL: /\bpostgres(ql)?\b/i, MongoDB: /\bmongo(db)?\b/i,
  CSS: /\bcss3?\b/i, HTML: /\bhtml5?\b/i, Git: /\bgit(hub|lab)?\b/i, Tailwind: /\btailwind/i, '.NET': /\.net\b|\bc#/i, AWS: /\baws\b/i,
};
const patternOf = (skill) => PATTERNS[skill] || new RegExp(`\\b${skill.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i');

const textOf = (v) => (typeof v === 'string' ? v : v && typeof v === 'object' ? Object.values(v).map(textOf).join(' ') : '');
export const skillsUsed = (value, skills) => skills.filter((s) => patternOf(s).test(textOf(value)));

/** Most relevant first; equal ones keep their order. */
const byUse = (list, skills) => (Array.isArray(list)
  ? list.map((item, i) => ({ item, i, n: skillsUsed(item, skills).length })).sort((a, b) => b.n - a.n || a.i - b.i).map((x) => x.item)
  : list);

// Commas inside brackets, as in "AWS (S3, EC2)", do not separate two skills
const orderValue = (value, skills) => (typeof value === 'string' ? byUse(value.split(/,(?![^()]*\))/).map((s) => s.trim()).filter(Boolean), skills).join(', ') : value);

export const tailorResume = (resume, skills) => ({
  ...resume,
  skills: Array.isArray(resume.skills)
    ? byUse(resume.skills, skills).map((group) => ({ ...group, value: orderValue(group.value, skills) }))
    : resume.skills && Object.fromEntries(Object.entries(resume.skills).map(([k, v]) => [k, orderValue(v, skills)])),
  // Jobs stay in date order; inside each, the projects and lines that matter here come first
  experience: (resume.experience || []).map((job) => ({
    ...job,
    bullets: byUse(job.bullets, skills),
    ...(job.projects && { projects: byUse(job.projects, skills).map((p) => ({ ...p, bullets: byUse(p.bullets, skills) })) }),
  })),
  ...(resume.projects && { projects: byUse(resume.projects, skills) }),
});

// The city keeps two openings with one title apart. Trimmed, as the server trims the name it saves
export const versionName = (job) => {
  const place = String(job.location || '').split(/[,;]/).map((s) => s.trim()).find((s) => s && !/^(remote|hybrid)$/i.test(s));
  return `${`${job.company} - ${job.title}`.slice(0, 74)}${place ? ` (${place.slice(0, 22)})` : ''}`.trim();
};
