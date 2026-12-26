// The public job lists that are read. Only these hosts are ever called, and nothing about the owner is sent to them.
// Greenhouse, Lever, Ashby and SmartRecruiters publish a company's openings for anyone to read.
// Himalayas is a free search of remote jobs; the page names it as the source and links back, as it asks.
// LinkedIn, Naukri and Indeed have no such list, so the page only links to their own search.
const crypto = require('crypto');
const { SENIOR, roleOf, inIndia } = require('./jobMatch');

const COMPANIES = {
  greenhouse: {
    okta: 'Okta', zscaler: 'Zscaler', databricks: 'Databricks', rubrik: 'Rubrik', mongodb: 'MongoDB', gitlab: 'GitLab', stripe: 'Stripe', coinbase: 'Coinbase',
    fivetran: 'Fivetran', druva: 'Druva', twilio: 'Twilio', airbnb: 'Airbnb', sumologic: 'Sumo Logic', hackerrank: 'HackerRank', glance: 'Glance', samsara: 'Samsara',
    yugabyte: 'Yugabyte', highradius: 'HighRadius', commvault: 'Commvault', newrelic: 'New Relic', netskope: 'Netskope', zuora: 'Zuora', celonis: 'Celonis',
  },
  lever: { meesho: 'Meesho', netomi: 'Netomi', paytm: 'Paytm', mindtickle: 'Mindtickle', hevodata: 'Hevo Data', fampay: 'FamPay' },
  ashby: { sarvam: 'Sarvam AI', atlan: 'Atlan', plane: 'Plane', smallest: 'Smallest.ai', ema: 'Ema' },
  smartrecruiters: { BoschGroup: 'Bosch', Swiggy: 'Swiggy', freshworks: 'Freshworks', LinkedIn3: 'LinkedIn', Experian: 'Experian', NielsenIQ: 'NielsenIQ' },
};

const TIMEOUT_MS = 15000;
const MAX_BYTES = 8 * 1024 * 1024;
const MAX_PER_COMPANY = 80;
const SEARCHES = ['react developer', 'node.js developer', 'full stack developer', 'frontend developer', 'javascript developer'];
const SEARCH_PAGES = 3;
const MAX_TEXT = 8000;

const getJson = async (url) => {
  const res = await fetch(url, { signal: AbortSignal.timeout(TIMEOUT_MS), headers: { Accept: 'application/json' } });
  if (!res.ok) throw new Error(`${res.status}`);
  if (Number(res.headers.get('content-length')) > MAX_BYTES) throw new Error('answer too large');
  const body = await res.text();
  if (body.length > MAX_BYTES) throw new Error('answer too large');
  return JSON.parse(body);
};

const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', rsquo: '’', lsquo: '‘', ndash: '–', mdash: '—', rdquo: '”', ldquo: '“', bull: '•' };
const decode = (s) => s.replace(/&(?:#(\d{1,7})|#x([0-9a-f]{1,6})|(\w{2,6}));/gi, (all, dec, hex, name) => {
  if (name) return ENTITIES[name.toLowerCase()] ?? all;
  const code = dec ? Number(dec) : parseInt(hex, 16);
  return code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : '';
});
/** HTML to plain text with its line breaks. The page shows it as text, never as HTML. */
const plain = (html) => decode(String(html || '')
  .replace(/<(script|style)[\s\S]*?<\/\1>/gi, ' ').replace(/<li[^>]*>/gi, '\n• ').replace(/<(br|\/p|\/h\d|\/div|\/ul|\/ol)[^>]*>/gi, '\n').replace(/<[^>]*>/g, ' '))
  .replace(/[ \t\u00a0]+/g, ' ').replace(/ ?\n ?/g, '\n').replace(/\n{3,}/g, '\n\n').trim();

const httpsOnly = (url) => { try { return new URL(url).protocol === 'https:' ? url : ''; } catch { return ''; } };
/**
 * The openings worth keeping: developer work in India at any level, elsewhere only when the title is not senior.
 * The cap comes after sorting, so senior titles never push out the ones that can fit.
 */
const pick = (jobs, title, location) => {
  const rank = (j) => (SENIOR.test(title(j)) ? 2 : 0) + (inIndia(location(j)) ? 0 : 1);
  return jobs.filter((j) => roleOf(title(j)) && (inIndia(location(j)) || !SENIOR.test(title(j))))
    .sort((a, b) => rank(a) - rank(b)).slice(0, MAX_PER_COMPANY);
};
/** Every place a posting names, once each, led by "Remote" or "Hybrid" when the company lists it so. */
const places = (list, type) => {
  const text = [...new Set(list.filter(Boolean))].join('; ');
  const word = /hybrid/i.test(type) ? 'Hybrid' : /remote/i.test(type) ? 'Remote' : '';
  return word && !new RegExp(word, 'i').test(text) ? [word, text].filter(Boolean).join(', ') : text;
};
const leverPlace = (j) => places([j.categories?.location, ...(j.categories?.allLocations || [])], j.workplaceType);
const ashbyPlace = (j) => places([j.location, ...(j.secondaryLocations || []).map((l) => l?.location)], /hybrid/i.test(j.workplaceType) ? 'hybrid' : j.isRemote ? 'remote' : j.workplaceType);
const isoDate = (v) => { const d = new Date(v); return v && !Number.isNaN(d.getTime()) ? d.toISOString() : null; };

/** A few at a time, so a small server is not flooded. One that fails is left out. */
const inTurns = async (list, size, work) => {
  const out = [];
  for (let i = 0; i < list.length; i += size) {
    const results = await Promise.allSettled(list.slice(i, i + size).map(work));
    results.forEach((r) => r.status === 'fulfilled' && r.value && out.push(r.value));
  }
  return out;
};

const READERS = {
  greenhouse: async (slug) => {
    const base = `https://boards-api.greenhouse.io/v1/boards/${slug}/jobs`;
    const list = pick((await getJson(base)).jobs, (j) => j.title, (j) => j.location?.name || '');
    return inTurns(list, 4, async (j) => {
      const full = await getJson(`${base}/${encodeURIComponent(j.id)}`);
      return { ext: String(j.id), title: j.title, location: j.location.name, url: j.absolute_url, posted: isoDate(full.first_published || j.updated_at), description: plain(decode(full.content || '')) };
    });
  },
  lever: async (slug) => pick(await getJson(`https://api.lever.co/v0/postings/${slug}?mode=json`), (j) => j.text, leverPlace)
    .map((j) => ({
      ext: j.id, title: j.text, location: leverPlace(j), url: j.hostedUrl, posted: isoDate(j.createdAt),
      description: [j.descriptionPlain, ...(j.lists || []).map((l) => `${l.text}\n${plain(l.content)}`), j.additionalPlain].filter(Boolean).join('\n\n'),
    })),
  ashby: async (slug) => pick((await getJson(`https://api.ashbyhq.com/posting-api/job-board/${slug}`)).jobs, (j) => j.title, ashbyPlace)
    .map((j) => ({ ext: j.id, title: j.title, location: ashbyPlace(j), url: j.jobUrl, posted: isoDate(j.publishedAt), description: j.descriptionPlain || plain(j.descriptionHtml) })),
  smartrecruiters: async (slug) => {
    const base = `https://api.smartrecruiters.com/v1/companies/${slug}/postings`;
    const list = [];
    for (let offset = 0; offset < 700; offset += 100) {
      const page = await getJson(`${base}?country=in&limit=100&offset=${offset}`);
      list.push(...page.content);
      if (offset + 100 >= page.totalFound) break;
    }
    const mine = pick(list, (j) => j.name, () => 'India');
    return inTurns(mine, 4, async (j) => {
      const full = await getJson(`${base}/${encodeURIComponent(j.id)}`);
      const parts = Object.values(full.jobAd?.sections || {}).map((s) => (s?.text ? `${s.title || ''}\n${plain(s.text)}` : ''));
      return {
        ext: j.id, title: j.name, location: places([[j.location?.city, 'India'].filter(Boolean).join(', ')], j.location?.hybrid ? 'hybrid' : j.location?.remote ? 'remote' : ''), url: `https://jobs.smartrecruiters.com/${slug}/${j.id}`,
        posted: isoDate(j.releasedDate), description: parts.filter(Boolean).join('\n\n'),
      };
    });
  },
  // Remote jobs open to people in India, from many companies
  himalayas: async () => {
    const found = new Map();
    for (const query of SEARCHES) {
      for (let page = 1; page <= SEARCH_PAGES; page++) {
        const { jobs = [] } = await getJson(`https://himalayas.app/jobs/api/search?q=${encodeURIComponent(query)}&country=IN&sort=recent&page=${page}`);
        jobs.forEach((j) => found.set(j.guid, j));
        if (jobs.length < 20) break;
      }
    }
    const live = [...found.values()].filter((j) => !j.expiryDate || j.expiryDate * 1000 > Date.now());
    return live.filter((j) => roleOf(j.title) && !SENIOR.test(j.title) && !(j.seniority?.length && j.seniority.every((s) => /senior|manager|director|executive/i.test(s))))
      .map((j) => ({
        ext: crypto.createHash('sha1').update(String(j.guid)).digest('hex').slice(0, 20), company: j.companyName, title: j.title,
        location: !j.locationRestrictions?.length ? 'Remote, worldwide' : j.locationRestrictions.includes('India') ? 'Remote, India' : `Remote, ${j.locationRestrictions.slice(0, 4).join(', ')}`,
        url: j.applicationLink, posted: j.pubDate ? new Date(j.pubDate * 1000).toISOString() : null, description: plain(j.description),
      }));
  },
};

const clean = (job, source, company) => {
  const url = httpsOnly(job.url);
  if (!url) return null;
  return {
    id: `${source}:${company.slug || 'all'}:${job.ext}`.slice(0, 200), source, company: (job.company || company.name).slice(0, 150),
    title: String(job.title).trim().slice(0, 250), location: String(job.location).slice(0, 250), url: url.slice(0, 1000), posted: Number.isNaN(Date.parse(job.posted)) ? null : new Date(job.posted).toISOString(), // one bad date must not stop the save
    description: String(job.description || '').slice(0, MAX_TEXT),
  };
};

/** Every opening that could matter. `failed` names the companies that did not answer. */
const readAllSources = async () => {
  const tasks = Object.entries(COMPANIES).flatMap(([source, list]) => Object.entries(list).map(([slug, name]) => ({ source, slug, name, read: () => READERS[source](slug) })));
  tasks.push({ source: 'himalayas', slug: '', name: 'Himalayas', read: () => READERS.himalayas() });
  const jobs = [];
  const failed = [];
  for (let i = 0; i < tasks.length; i += 6) {
    const batch = tasks.slice(i, i + 6);
    (await Promise.allSettled(batch.map((t) => t.read()))).forEach((r, n) => {
      const t = batch[n];
      if (r.status === 'fulfilled') jobs.push(...r.value.map((j) => clean(j, t.source, t)).filter(Boolean));
      else { failed.push(t.name); console.warn(`[Jobs] ${t.name} could not be read: ${r.reason?.message}`); }
    });
  }
  return { jobs, failed, sources: tasks.length };
};

module.exports = { readAllSources, COMPANIES, READERS, plain, decode };
