import api from '@/services/httpClient';
import { hasInterviewAhead, needsFollowUp } from '@/features/jobs/utils/jobs';
import { backupAPI, bookmarkAPI, interviewAPI, jobAPI, learningAPI, notesAPI, portfolioAPI, prepAPI, projectAPI, todoAPI } from '@/services/api';

/** What the dashboard reads: name → [request, how to get the list out of the answer]. */
const SOURCES = {
  notes: [() => notesAPI.getAll(), (d) => d.notes],
  questions: [() => interviewAPI.getAll(), (d) => d.questions],
  todos: [() => todoAPI.getAll(), (d) => d.todos],
  learning: [() => learningAPI.getAll(), (d) => d.resources],
  bookmarks: [() => bookmarkAPI.getAll(), (d) => d.bookmarks],
  projects: [() => projectAPI.getAll(), (d) => d.projects],
  portfolio: [() => portfolioAPI.get(), (d) => (d.config || d.portfolio)?.projects],
  prep: [() => prepAPI.get(), (d) => d],
};

export const EMPTY_DATA = Object.fromEntries(Object.keys(SOURCES).map((k) => [k, []]));

/** Loads every list. One that fails becomes null (shown as "–"); only when all fail is it an error. */
export async function loadDashboard(isOwner) {
  const names = Object.keys(SOURCES);
  const [backup, jobs, messages, ...results] = await Promise.allSettled([
    isOwner ? backupAPI.status() : Promise.resolve(null),
    jobAPI.getAll(),
    isOwner ? api.get('/messages', { params: { page: 1 } }) : Promise.resolve(null),
    ...names.map((n) => SOURCES[n][0]()),
  ]);
  const failed = results.filter((r) => r.status === 'rejected');
  if (failed.length === names.length) throw failed[0].reason;
  const data = Object.fromEntries(results.map((r, i) => [names[i], r.status === 'fulfilled' ? SOURCES[names[i]][1](r.value.data) || [] : null]));
  // Backup is an extra: when it fails, nothing is said about it. Failed jobs or messages count as a problem.
  const lastBackup = backup.status === 'fulfilled' ? backup.value?.data?.lastBackupAt : undefined;
  const jobList = jobs.status === 'fulfilled' ? jobs.value.data?.jobs || [] : null;
  return { ...data, jobs: jobList, lastBackup, messages: messages.status === 'rejected' ? null : messages.value?.data?.messages || [], problem: [...failed, jobs, messages].find((r) => r.status === 'rejected')?.reason || null };
}

/* ---------- "Added over time" ---------- */
const KINDS = [['notes', 'notes'], ['questions', 'questions'], ['todos', 'tasks'], ['learning', 'learning'], ['bookmarks', 'bookmarks'], ['projects', 'projects']];
export const RANGES = [['7d', '7 days'], ['12w', '12 weeks'], ['12m', '12 months']];

const buckets = (range) => {
  const now = new Date();
  const day = (offset) => new Date(now.getFullYear(), now.getMonth(), now.getDate() + offset);
  const short = (d) => d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
  if (range === '7d') return Array.from({ length: 7 }, (_, i) => ({ from: day(i - 6), to: day(i - 5), label: day(i - 6).toLocaleDateString('en-IN', { weekday: 'short' }), title: short(day(i - 6)) }));
  if (range === '12w') return Array.from({ length: 12 }, (_, i) => { const from = day((i - 12) * 7 + 1); const to = day((i - 11) * 7 + 1); return { from, to, label: i % 3 === 2 ? short(from) : '', title: `${short(from)} – ${short(new Date(to - 1))}` }; });
  return Array.from({ length: 12 }, (_, i) => { const from = new Date(now.getFullYear(), now.getMonth() - 11 + i, 1); return { from, to: new Date(now.getFullYear(), now.getMonth() - 10 + i, 1), label: from.toLocaleDateString('en-IN', { month: 'narrow' }), title: from.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' }) }; });
};

/** Items created per day, week or month, with how many of each kind. */
export const addedOverTime = (data, range) => buckets(range).map((b) => {
  const counts = KINDS.map(([key, name]) => [name, (data[key] || []).filter((x) => { const t = new Date(x.created_at); return t >= b.from && t < b.to; }).length]).filter(([, n]) => n > 0);
  return { key: b.title, label: b.label, title: b.title, value: counts.reduce((sum, [, n]) => sum + n, 0), details: counts.map(([name, n]) => `${n} ${name}`).join(', ') };
});

/* ---------- job applications ---------- */
export const jobReminders = (jobs = []) => ({ followUps: jobs.filter(needsFollowUp), interviews: jobs.filter(hasInterviewAhead).sort((a, b) => new Date(a.interview_at) - new Date(b.interview_at)) });

/* ---------- backup reminder ---------- */
const BACKUP_EVERY_DAYS = 14;

/** Text for "Needs attention", or null when the last backup is recent (or unknown: undefined). */
export const backupReminder = (lastBackup) => {
  if (lastBackup === undefined) return null;
  if (!lastBackup) return 'You have no backup yet';
  const days = Math.floor((Date.now() - new Date(lastBackup)) / 864e5);
  return days >= BACKUP_EVERY_DAYS ? `Your last backup is ${days} days old` : null;
};

/* ---------- small sums ---------- */
export const PAYMENTS = ['paid', 'partial', 'unpaid'];
export const paymentOf = (project) => (PAYMENTS.includes(project.payment_status) ? project.payment_status : 'unpaid');
export const sumAmount = (projects) => projects.reduce((sum, p) => sum + (Number(p.total_amount) || 0), 0);

export const masteryByCategory = (questions) => {
  const groups = {};
  questions.forEach((q) => { const g = (groups[q.category || 'General'] ||= { total: 0, mastered: 0 }); g.total += 1; if (q.is_mastered) g.mastered += 1; });
  return Object.entries(groups).sort((a, b) => b[1].total - a[1].total);
};
