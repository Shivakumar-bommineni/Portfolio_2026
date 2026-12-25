import { bookmarkAPI, interviewAPI, jobAPI, learningAPI, notesAPI, projectAPI, snippetAPI, todoAPI } from '@/services/api';

const FRESH_MS = 60 * 1000;
const join = (...parts) => parts.flat().filter(Boolean).join(' ');

/** Every list that can be searched: how it is loaded, and how one item becomes a result. */
const SOURCES = [
  { type: 'Note', load: () => notesAPI.getAll(), list: 'notes', item: (n) => ({ title: n.title, text: join(n.content, n.tags), to: `/notes?open=${n.id}` }) },
  { type: 'Task', load: () => todoAPI.getAll(), list: 'todos', item: (t) => ({ title: t.title, text: join(t.description, t.tags), to: `/todos?open=${t.id}` }) },
  { type: 'Job', load: () => jobAPI.getAll(), list: 'jobs', item: (j) => ({ title: `${j.company}: ${j.role}`, text: join(j.location, j.notes), to: `/jobs?open=${j.id}` }) },
  { type: 'Bookmark', load: () => bookmarkAPI.getAll(), list: 'bookmarks', item: (b) => ({ title: b.title || b.url, text: join(b.url, b.description, b.tags), to: `/bookmarks?open=${b.id}` }) },
  { type: 'Snippet', load: () => snippetAPI.getAll(), list: 'snippets', item: (s) => ({ title: s.title, text: join(s.notes, s.tags, s.code), to: `/snippets?open=${s.id}` }) },
  { type: 'My question', load: () => interviewAPI.getAll(), list: 'questions', item: (q) => ({ title: q.question, text: join(q.answer, q.category), to: `/interview?open=${q.id}` }) },
  { type: 'Learning', load: () => learningAPI.getAll(), list: 'resources', item: (l) => ({ title: l.name, text: join(l.notes, l.tags), to: `/learning?open=${l.id}` }) },
  { type: 'Project', load: () => projectAPI.getAll(), list: 'projects', item: (p) => ({ title: p.name, text: join(p.client, p.description, p.tech_stack), to: `/projects?open=${p.id}` }) },
];
// The built-in questions are part of the site
const loadPrep = async () => (await import('@/features/daily-prep/content')).QUESTIONS.map((q) => ({
  id: q.key, type: 'Prep question', title: q.question, text: join(q.answer, q.skill), to: `/prep?tab=questions&q=${encodeURIComponent(q.question)}`,
}));

let kept = { user: null, at: 0, items: [] };
export const keptItems = (user) => (kept.user === user ? kept.items : []);

/** Loads everything, or nothing when it was loaded less than a minute ago. `failed` names what could not be loaded. */
export async function loadItems(user) {
  if (kept.user === user && Date.now() - kept.at < FRESH_MS) return { items: kept.items, failed: [] };
  const results = await Promise.allSettled([loadPrep(), ...SOURCES.map((s) => s.load())]);
  const [prep, ...lists] = results;
  const items = SOURCES.flatMap((s, i) => (lists[i].status === 'fulfilled' ? (lists[i].value.data[s.list] || []).map((x) => ({ id: `${s.type}${x.id}`, type: s.type, ...s.item(x) })) : []));
  const all = [...items, ...(prep.status === 'fulfilled' ? prep.value : [])];
  // 404: the server does not know this list yet
  const failed = SOURCES.filter((_, i) => lists[i].status === 'rejected' && lists[i].reason?.response?.status !== 404).map((s) => s.type.toLowerCase());
  kept = { user, at: failed.length ? 0 : Date.now(), items: all };
  return { items: all, failed };
}
export const forgetItems = () => { kept = { user: null, at: 0, items: [] }; };

/** Items that have every word, best first: at the start of the title, in the title, then in the text. */
export function findItems(items, query, max = 30) {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  const score = (item) => {
    const title = String(item.title || '').toLowerCase();
    const text = String(item.text || '').toLowerCase();
    let total = title.startsWith(words.join(' ')) ? 5 : 0;
    for (const w of words) {
      const at = title.indexOf(w);
      if (at === 0 || (at > 0 && !/[a-z0-9]/.test(title[at - 1]))) total += 4;
      else if (at > 0) total += 2;
      else if (text.includes(w)) total += 1;
      else return 0;
    }
    return total + (item.type === 'Page' ? 3 : 0);
  };
  return items.map((item) => [score(item), item]).filter(([s]) => s > 0).sort((a, b) => b[0] - a[0]).slice(0, max).map(([, item]) => item);
}
