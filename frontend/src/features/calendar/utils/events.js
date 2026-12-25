import { timeText } from '@/features/jobs/utils/jobs';

/** What the calendar shows. `key` is also the filter. */
export const KINDS = [
  { key: 'task', label: 'Tasks', tone: '#3b82f6' },
  { key: 'interview', label: 'Interviews', tone: '#8b5cf6' },
  { key: 'follow', label: 'Follow-ups', tone: '#06b6d4' },
  { key: 'project', label: 'Project deadlines', tone: '#f59e0b' },
  { key: 'prep', label: 'Prep', tone: '#10b981' },
];
export const toneOf = (kind) => KINDS.find((k) => k.key === kind).tone;

const localDay = (iso) => new Date(iso).toLocaleDateString('en-CA');

/** All dated things of the workspace as { id, day, kind, title, note, to, done, order }. Dates stay the day that was picked. */
export const buildEvents = ({ todos = [], jobs = [], projects = [], prep = {} }) => [
  ...todos.filter((t) => t.due_date).map((t) => ({
    id: `t${t.id}`, day: t.due_date.slice(0, 10), kind: 'task', title: t.title, note: t.status === 'done' ? 'Done' : 'Task due', to: `/todos?open=${t.id}`, done: t.status === 'done', order: 2,
  })),
  ...jobs.filter((j) => j.interview_at).map((j) => ({
    id: `i${j.id}`, day: localDay(j.interview_at), kind: 'interview', title: `Interview: ${j.company}`, note: `${timeText(j.interview_at)} · ${j.role}`, to: `/jobs?open=${j.id}`, done: j.stage === 'rejected', order: 0,
  })),
  ...jobs.filter((j) => j.follow_up_on && j.stage !== 'rejected').map((j) => ({
    id: `f${j.id}`, day: j.follow_up_on, kind: 'follow', title: `Follow up: ${j.company}`, note: j.role, to: `/jobs?open=${j.id}`, order: 1,
  })),
  ...projects.filter((p) => p.end_date).map((p) => ({
    id: `p${p.id}`, day: p.end_date.slice(0, 10), kind: 'project', title: p.name, note: p.status === 'completed' ? 'Completed' : 'Project deadline', to: `/projects?open=${p.id}`, done: p.status === 'completed', order: 1,
  })),
  ...(prep.activity || []).filter((a) => a.points > 0).map((a) => {
    const finished = (prep.days || []).filter((d) => d.completed_on === a.day).map((d) => d.plan_day);
    return { id: `a${a.day}`, day: a.day, kind: 'prep', title: finished.length ? `Prep day ${finished.join(', ')} finished` : 'Daily prep', note: `${a.points} done`, to: '/prep', done: false, order: 3 };
  }),
].sort((a, b) => a.day.localeCompare(b.day) || a.order - b.order || a.title.localeCompare(b.title));

const pad = (n) => String(n).padStart(2, '0');
export const keyOf = (date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

/** The weeks of a month ('2026-12'), Monday first, with the days around it. */
export const monthDays = (month) => {
  const [y, m] = month.split('-').map(Number);
  const lead = (new Date(y, m - 1, 1).getDay() + 6) % 7;
  const cells = Math.ceil((lead + new Date(y, m, 0).getDate()) / 7) * 7;
  return Array.from({ length: cells }, (_, i) => keyOf(new Date(y, m - 1, 1 - lead + i)));
};
export const shiftMonth = (month, by) => { const [y, m] = month.split('-').map(Number); return keyOf(new Date(y, m - 1 + by, 1)).slice(0, 7); };
