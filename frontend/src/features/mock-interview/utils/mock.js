/** How an answer went, and what it counts. */
export const MARKS = [
  { key: 'good', label: 'I knew it', short: 'known', tone: '#10b981', worth: 1 },
  { key: 'partly', label: 'Partly', short: 'partly', tone: '#f59e0b', worth: 0.5 },
  { key: 'missed', label: 'Missed', short: 'missed', tone: '#ef4444', worth: 0 },
];
export const COUNTS = [5, 10, 15, 20];
export const PACES = [[1, '1 minute each'], [2, '2 minutes each'], [3, '3 minutes each']];
export const ALL = 'All topics';
export const OWN = 'My questions';

export const scoreOf = (marks) => Math.round((marks.reduce((sum, k) => sum + MARKS.find((m) => m.key === k).worth, 0) / marks.length) * 100);
export const toneOf = (score) => (score >= 75 ? '#10b981' : score >= 50 ? '#f59e0b' : '#ef4444');

export const clock = (ms) => { const s = Math.ceil(ms / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };

/** `count` different questions in random order. */
export const pick = (list, count, random = Math.random) => {
  const all = [...list];
  for (let i = all.length - 1; i > 0; i--) { const k = Math.floor(random() * (i + 1)); [all[i], all[k]] = [all[k], all[i]]; }
  return all.slice(0, count);
};
