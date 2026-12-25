// Official news of the tools in the owner's stack. Only these four addresses are ever read.
const SOURCES = [
  { name: 'React', url: 'https://react.dev/rss.xml' },
  { name: 'Next.js', url: 'https://nextjs.org/feed.xml' },
  { name: 'Node.js', url: 'https://nodejs.org/en/feed/blog.xml' },
  { name: 'PostgreSQL', url: 'https://www.postgresql.org/news.rss' },
];
const PER_SOURCE = 25;
const FRESH_MS = 6 * 60 * 60 * 1000;
const RETRY_MS = 5 * 60 * 1000; // after a failure
const TIMEOUT_MS = 10000;
const MAX_BYTES = 3 * 1024 * 1024;

const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };
const decode = (s) => s.replace(/&(?:#(\d{1,7})|#x([0-9a-f]{1,6})|(\w{2,6}));/gi, (all, dec, hex, name) => {
  if (name) return ENTITIES[name.toLowerCase()] ?? all;
  const code = dec ? Number(dec) : parseInt(hex, 16);
  return code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : '';
});

/** The content of a tag as written: CDATA as it is, otherwise with the entities decoded once. */
const tagOf = (xml, name) => {
  const raw = xml.match(new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)</${name}>`))?.[1] || '';
  const cdata = raw.match(/^\s*<!\[CDATA\[([\s\S]*?)\]\]>\s*$/);
  return cdata ? cdata[1] : decode(raw);
};

/** HTML to one line of plain text. The page shows it as text, never as HTML. */
const plain = (html) => decode(html.replace(/<(script|style)[\s\S]*?<\/\1>/gi, ' ').replace(/<[^>]*>/g, ' ')).replace(/\s+/g, ' ').trim();
const shorten = (s, max) => (s.length > max ? `${s.slice(0, max).replace(/\s+\S*$/, '')}…` : s);

const parseFeed = (xml, source) => [...xml.matchAll(/<item[\s>][\s\S]*?<\/item>/g)].slice(0, PER_SOURCE).map(([item]) => {
  const link = tagOf(item, 'link').trim();
  const date = new Date(tagOf(item, 'pubDate').trim());
  return {
    source,
    title: shorten(plain(tagOf(item, 'title')), 200),
    link,
    date: Number.isNaN(date.getTime()) ? null : date.toISOString(),
    summary: shorten(plain(tagOf(item, 'description')), 320),
  };
}).filter((x) => x.title && /^https?:\/\//.test(x.link));

const cache = new Map(); // name → { items, at, failed }

const load = async ({ name, url }) => {
  const known = cache.get(name);
  if (known && Date.now() - known.at < (known.failed ? RETRY_MS : FRESH_MS)) return known;
  let next;
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(TIMEOUT_MS), headers: { accept: 'application/rss+xml, application/xml' } });
    if (!res.ok) throw new Error(`status ${res.status}`);
    const xml = await res.text();
    if (xml.length > MAX_BYTES) throw new Error('too large');
    const items = parseFeed(xml, name);
    if (!items.length) throw new Error('no items found');
    next = { items, at: Date.now(), failed: false };
  } catch (err) {
    console.warn(`news: ${name} could not be read:`, err.message);
    next = { items: known?.items || [], at: Date.now(), failed: true }; // the older list is better than none
  }
  cache.set(name, next);
  return next;
};

/** Newest first. `missing` are the sources without anything to show. */
const getNews = async () => {
  const lists = await Promise.all(SOURCES.map(load));
  return {
    items: lists.flatMap((l) => l.items).sort((a, b) => (b.date || '').localeCompare(a.date || '')),
    sources: SOURCES.map((s) => s.name),
    missing: SOURCES.filter((_, i) => !lists[i].items.length).map((s) => s.name),
  };
};

module.exports = { getNews, parseFeed };
