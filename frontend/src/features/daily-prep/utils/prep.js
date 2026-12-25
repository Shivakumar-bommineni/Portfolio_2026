// Dates, streak and plan position. Kept free of the content files, because the dashboard uses it too.
export const PLAN_DAYS = 42;
export const TASKS = ['topic', 'questions', 'coding', 'speaking'];
export const EMPTY_PREP = { days: [], reviews: [], activity: [] };

/** A date as 2026-12-25 in the person's own time zone. */
export const dateKey = (date = new Date()) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
export const shiftDate = (key, days) => { const [y, m, d] = key.split('-').map(Number); return dateKey(new Date(y, m - 1, d + days)); };
export const daysUntil = (key, today) => Math.round((Date.parse(key) - Date.parse(today)) / 864e5);

/** Days in a row with something done. Today counts once something is done; until then the streak from yesterday stays. */
export const streakOf = (activity, today) => {
  const done = new Set(activity.filter((a) => a.points > 0).map((a) => a.day));
  let day = done.has(today) ? today : shiftDate(today, -1);
  let count = 0;
  while (done.has(day)) { count += 1; day = shiftDate(day, -1); }
  return count;
};

/** The plan day to show: one that was finished today, else the first unfinished one. After day 42: 42. */
export const currentDay = (days, today) => {
  const of = (n) => days.find((d) => d.plan_day === n);
  const open = Array.from({ length: PLAN_DAYS }, (_, i) => i + 1).find((n) => !of(n)?.completed_on) || null;
  const finished = days.filter((d) => d.completed_on === today && d.plan_day === (open || PLAN_DAYS + 1) - 1)[0];
  if (finished && !(open && of(open)?.tasks.length)) return finished.plan_day;
  return open || PLAN_DAYS;
};

export const dueReviews = (reviews, today) => reviews.filter((r) => r.due_on <= today);
export const doneDays = (days) => days.filter((d) => d.completed_on).length;

/** The last 7 days, or 8 weeks, for the chart. */
export const activityChart = (activity, today, range) => {
  const points = Object.fromEntries(activity.map((a) => [a.day, a.points]));
  const show = (key, options) => { const [y, m, d] = key.split('-').map(Number); return new Date(y, m - 1, d).toLocaleDateString('en-IN', options); };
  const short = (key) => show(key, { day: 'numeric', month: 'short' });
  if (range === 'days') {
    return Array.from({ length: 7 }, (_, i) => shiftDate(today, i - 6))
      .map((key) => ({ key, label: show(key, { weekday: 'short' }), title: short(key), value: points[key] || 0 }));
  }
  return Array.from({ length: 8 }, (_, i) => {
    const from = shiftDate(today, (i - 8) * 7 + 1);
    const week = Array.from({ length: 7 }, (_, d) => shiftDate(from, d));
    return { key: from, label: i % 2 ? short(from) : '', title: `${short(from)} – ${short(week[6])}`, value: week.reduce((sum, k) => sum + (points[k] || 0), 0) };
  });
};
