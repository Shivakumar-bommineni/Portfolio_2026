const dayStart = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();

/** Whole days between a date and today (0 = today). No date counts as now. */
export const daysAgo = (iso) => (iso ? Math.round((dayStart(new Date()) - dayStart(new Date(iso))) / 864e5) : 0);

/** "Just now", "5 min ago", "2 h ago", "Yesterday", "23 Dec", "7 Nov 2025". */
export const timeAgo = (iso) => {
  if (!iso) return 'Just now';
  const date = new Date(iso);
  const mins = Math.floor((Date.now() - date.getTime()) / 6e4);
  const days = daysAgo(iso);
  if (days <= 0) return mins < 1 ? 'Just now' : mins < 60 ? `${mins} min ago` : `${Math.floor(mins / 60)} h ago`;
  if (days === 1) return 'Yesterday';
  const year = date.getFullYear() === new Date().getFullYear() ? undefined : 'numeric';
  return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year });
};

/** "25 Dec 2026, 12:01 am" */
export const fullDate = (iso) => (iso ? new Date(iso).toLocaleString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' }) : '');
