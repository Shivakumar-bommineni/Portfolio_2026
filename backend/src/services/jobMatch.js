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
const OTHER_STACK = /\bangular\b|\bjava\b|\bpython\b|\bphp\b|\bruby\b|\bgolang\b|\bkotlin\b|\.net\b|\bc#|\bc\+\+/i;

const skillsIn = (text) => SKILLS.filter(([, test]) => test.test(text)).map(([name]) => name);

const OTHER_WORK = /\b(android|ios|mobile|data|machine learning|ml|ai research|devops|sre|reliability|security|network|qa|quality|test|sdet|support|sales|solutions?|field|customer|embedded|firmware|salesforce|sap|recruit)/i;
const SENIOR = /\b(senior|sr|staff|principal|lead|leader|manager|architect|director|head|vp|distinguished)\b|\b(engineer|developer|sde|mts|member of technical staff)[\s-]*(3|4|5|iii|iv)\b/i;

/** 'frontend' | 'backend' | 'fullstack' | 'software', or null when it is another kind of work. */
const roleOf = (title) => {
  if (/\bintern(ship)?\b/i.test(title)) return null;
  if (/full[\s-]?stack|\bmern\b|\bmean stack\b/i.test(title)) return 'fullstack';
  if (/front[\s-]?end|\bui (developer|engineer)\b|\breact\b(?!\s+native)/i.test(title)) return 'frontend';
  if (OTHER_WORK.test(title)) return null;
  if (/back[\s-]?end|\bnode/i.test(title)) return 'backend';
  if (/\b(javascript|typescript|next\.?js|vue(\.?js)?)\b.*\b(developer|engineer)\b/i.test(title)) return 'frontend';
  if (/software (development )?engineer|software developer|web (developer|engineer)|application (developer|engineer)|\bSDE[\s-]?[12I]{0,2}\b|member of technical staff|product engineer/i.test(title)) return 'software';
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

const INDIA = /\bindia\b|hyderabad|bangalore|bengaluru|pune|mumbai|chennai|gurgaon|gurugram|noida|delhi|kolkata|kochi|ahmedabad|coimbatore|jaipur|indore|chandigarh|trivandrum|thiruvananthapuram|visakhapatnam|mysuru|mysore|nagpur/i;
const inIndia = (location) => INDIA.test(location || '');

/** Where the job can be done from, seen from India. Only 'india' and 'remote' are open without a permit. */
const regionOf = (location) => {
  if (inIndia(location)) return 'india';
  const text = String(location || '');
  if (/worldwide|anywhere|\bglobal\b|\bapac\b|\basia\b/i.test(text)) return 'remote';
  return /remote/i.test(text) ? 'remote_limited' : 'abroad';
};

// "Hybrid cloud" is not a way of working, so the word has to stand next to one that is
const HYBRID = /\bhybrid[\s-]+(work(ing|place)?|role|position|model|schedule|setup|mode|environment|arrangement)\b|\b(work(ing|place)?( (type|model|mode|arrangement))?|location)\s*[:\-–(]\s*hybrid\b|\b[1-4]\s*(-\s*\d\s*)?days?\s+(a|per|each)\s+week\s+(in|at|from)\s+(the\s+|our\s+)?office/i;
const REMOTE = /\b(fully|100%)[\s-]+remote\b|\bthis is a remote\b|\b(work(ing|place)?( (type|model|mode|arrangement))?|location)\s*[:\-–]\s*remote\b|\bremote[\s-]first\b/i;

/** 'remote' | 'hybrid' | 'office'. What the posting is listed as counts first, then what its text says; else it is for the office it names. */
const modeOf = (job) => {
  const listed = `${job.title} ${job.location}`;
  if (/\bhybrid\b/i.test(listed)) return 'hybrid';
  if (/\bremote\b/i.test(listed)) return 'remote';
  if (HYBRID.test(job.description || '')) return 'hybrid';
  return REMOTE.test(job.description || '') ? 'remote' : 'office';
};

// Naming one of these is what makes a job the owner's kind of work
const FRAMEWORKS = ['React', 'Next.js', 'Node.js', 'Vue'];

/**
 * How well one job fits.
 *   owner  { skills: everything shown anywhere, listed: the resume's skill list, years: 1.8 }
 * `fits`: not a senior title, can be done from India, asks at most about a year more than the owner has (or does not say),
 * names the owner's stack, and the owner has at least half of the skills it asks for.
 */
const matchJob = (job, owner, now = Date.now()) => {
  const role = roleOf(job.title);
  const asked = skillsIn(`${job.title}\n${job.description}`);
  const matched = asked.filter((s) => owner.skills.includes(s));
  const missing = asked.filter((s) => !owner.skills.includes(s));
  const senior = SENIOR.test(job.title);
  const needs = [yearsIn(job.description), yearsIn(`experience ${job.title}`)].filter((n) => n !== null);
  const minYears = needs.length ? Math.max(...needs) : null;
  const region = regionOf(job.location);
  const open = region === 'india' || region === 'remote';

  const frameworks = matched.filter((s) => FRAMEWORKS.includes(s)).length;
  const core = matched.filter((s) => CORE.includes(s)).length;
  const inStack = OTHER_STACK.test(job.title) ? frameworks > 0 : core > 0;
  const share = asked.length ? matched.length / asked.length : 0;
  // A title naming the owner's stack is enough, however short the description is
  const inTitle = skillsIn(job.title).some((s) => CORE.includes(s) && matched.includes(s));
  const strong = inStack && ((frameworks > 0 && matched.length >= 2) || core >= 2 || inTitle);
  const fits = open && !senior && strong && share >= 0.5 && (minYears === null || minYears <= Math.floor(owner.years) + 1);
  // Worth a try: the owner's kind of work, though it asks a year more or more skills than the owner has
  const stretch = !fits && open && !senior && inStack && share >= 0.4 && (minYears === null || minYears <= Math.floor(owner.years) + 2);

  const listed = matched.filter((s) => (owner.listed || owner.skills).includes(s)).length;
  const old = job.posted && now - new Date(job.posted).getTime() > 90 * 864e5;
  const score = Math.round(share * 60) + listed * 6 + (matched.length - listed) * 3 + frameworks * 8
    + (role === 'fullstack' || role === 'frontend' ? 10 : 0) - (old ? 20 : 0) - Math.max(0, (minYears ?? 2) - Math.ceil(owner.years)) * 15;
  return { role, asked, matched, missing, percent: Math.round(share * 100), senior, min_years: minYears, region, mode: modeOf(job), fits, stretch, score };
};

module.exports = { SENIOR, skillsIn, roleOf, yearsIn, inIndia, regionOf, modeOf, matchJob };
