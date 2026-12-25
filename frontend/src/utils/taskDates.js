/** Today as 2026-12-31, in the person's own time zone. */
export const todayKey = () => new Date().toLocaleDateString('en-CA');

/** A task is overdue from the day after its due date, until it is done. */
export const isOverdue = (task) => Boolean(task.due_date) && task.status !== 'done' && String(task.due_date).slice(0, 10) < todayKey();

/** '2026-12-31' → "31 Dec 2026". Read as that day itself, not as midnight in London. */
export const dayText = (key, options = { day: 'numeric', month: 'short', year: 'numeric' }) => {
  if (!key) return '';
  const [y, m, d] = String(key).slice(0, 10).split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('en-IN', options);
};
