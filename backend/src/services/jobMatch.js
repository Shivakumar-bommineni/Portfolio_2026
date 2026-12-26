// What a job asks for, compared with the owner's resume. Plain text rules, no outside service.
const SKILLS = [
  ['React', /\breact(\.?js)?\b(?!\s+native)/i], ['Next.js', /\bnext\.?js\b/i], ['Node.js', /\bnode(\.?js)?\b/i], ['Express', /\bexpress(\.?js)?\b(?=[^a-z]|$)/i],
  ['JavaScript', /\bjavascript\b|\bES6\b/i], ['TypeScript', /\btypescript\b/i], ['HTML', /\bhtml5?\b/i], ['CSS', /\bcss3?\b/i], ['Tailwind', /\btailwind/i],
  ['Redux', /\bredux\b/i], ['Vue', /\bvue(\.?js)?\b|\bnuxt/i], ['PostgreSQL', /\bpostgres(ql)?\b/i], ['MySQL', /\bmysql\b/i], ['MongoDB', /\bmongo(db)?\b/i],
  ['SQL', /\bsql\b/i], ['REST APIs', /\brest(ful)?\s+(api|service)/i], ['GraphQL', /\bgraphql\b/i], ['AWS', /\baws\b|amazon web services/i],
  ['Azure', /\bazure\b/i], ['Docker', /\bdocker\b/i], ['Git', /\bgit(hub|lab)?\b/i], ['.NET', /\basp\.net\b|\.net\b|\bc#/i],
  ['Java', /\bjava\b/i], ['Python', /\bpython\b/i], ['Go', /\bgolang\b|\bGo\b(?=\s*[,/)]|\s+(or|and)\s)/], ['Ruby', /\bruby\b/i], ['Angular', /\bangular\b/i], ['Kotlin', /\bkotlin\b/i],
];
// The owner's stack: a job must ask for one of these, or name it in its title
const CORE = ['React', 'Next.js', 'Node.js', 'JavaScript', 'TypeScript', 'Vue'];

// A title that names another stack fits only when the job also asks for one of these
const FRAMEWORKS = ['React', 'Next.js', 'Node.js', 'Vue'];
const OTHER_STACK = /\bangular\b|\bjava\b|\bpython\b|\bphp\b|\bruby\b|\bgolang\b|\bkotlin\b|\.net\b|\bc#|\bc\+\+/i;

const skillsIn = (text) => SKILLS.filter(([, test]) => test.test(text)).map(([name]) => name);

const OTHER_WORK = /\b(android|ios|mobile|data|machine learning|ml|ai research|devops|sre|reliability|security|network|qa|quality|test|sdet|support|sales|solutions?|field|customer|embedded|firmware|salesforce|sap|intern(ship)?|recruit)/i;
const SENIOR = /\b(senior|sr|staff|principal|lead|leader|manager|architect|director|head|vp|distinguished)\b|\b(engineer|developer|sde|mts|member of technical staff)[\s-]*(3|4|5|iii|iv)\b/i;

/** 'frontend' | 'backend' | 'fullstack' | 'software', or null when it is another kind of work. */
const roleOf = (title) => {
  if (/full[\s-]?stack/i.test(title)) return 'fullstack';
  if (/front[\s-]?end|\bui (developer|engineer)\b|\breact\b(?!\s+native)/i.test(title)) return 'frontend';
  if (OTHER_WORK.test(title)) return null;
  if (/back[\s-]?end|\bnode/i.test(title)) return 'backend';
  if (/software (development )?engineer|software developer|web (developer|engineer)|application developer|\bSDE\b|member of technical staff|product engineer/i.test(title)) return 'software';
  return null;
};

/** The years of experience a description asks for, or null when it does not say. */
const yearsIn = (text) => {
  let need = null;
  for (const m of text.matchAll(/(\d{1,2})\s*(?:\+|plus)?\s*(?:(?:-|–|—|to)\s*(\d{1,2})\s*\+?\s*)?(?:years?|yrs?)\b/gi)) {
    const around = text.slice(Math.max(0, m.index - 90), m.index + m[0].length + 90);
    const n = Number(m[1]);
    // "for 20 years we have…" is about the company
    if (!/experience|experienced|professional|hands-on|working with|building|developing|industry/i.test(around) || n > 15) continue;
    need = Math.max(need ?? 0, n);
  }
  return need;
};

const INDIA = /india|hyderabad|bangalore|bengaluru|pune|mumbai|chennai|gurgaon|gurugram|noida|delhi/i;
const inIndia = (location) => INDIA.test(location || '');

/**
 * How well one job fits.
 *   owner  { skills: ['React', …], years: 1.8 }
 * `fits`: not a senior title, asks at most about a year more than the owner has (or does not say), and is in the owner's stack.
 */
const matchJob = (job, owner) => {
  const role = roleOf(job.title);
  const asked = skillsIn(`${job.title}\n${job.description}`);
  const matched = asked.filter((s) => owner.skills.includes(s));
  const senior = SENIOR.test(job.title);
  const minYears = yearsIn(job.description);
  const inStack = matched.some((s) => (OTHER_STACK.test(job.title) ? FRAMEWORKS : CORE).includes(s));
  const fits = !senior && inStack && (minYears === null || minYears <= Math.floor(owner.years) + 1);
  const score = matched.length * 10 + matched.filter((s) => CORE.includes(s)).length * 10
    + (role === 'fullstack' || role === 'frontend' ? 15 : 0) - (senior ? 40 : 0) - Math.max(0, (minYears ?? 2) - Math.ceil(owner.years)) * 15;
  // Worth a try: in the stack and not senior, but asks a year more than that
  const stretch = !fits && !senior && inStack && minYears !== null && minYears <= Math.floor(owner.years) + 2;
  return { role, asked, matched, senior, min_years: minYears, fits, stretch, score };
};

module.exports = { skillsIn, roleOf, yearsIn, inIndia, matchJob };
