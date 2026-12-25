// When a rated question comes back: Hard tomorrow, Okay after a few days, Easy after a week or more.
const RATINGS = ['easy', 'okay', 'hard'];
const MAX_DAYS = 60;

const isDate = (text) => /^\d{4}-\d{2}-\d{2}$/.test(text) && !Number.isNaN(Date.parse(text)) && new Date(text).toISOString().startsWith(text);

/** '2026-12-31' + 1 = '2027-01-01' */
const addDays = (date, days) => new Date(Date.parse(date) + days * 864e5).toISOString().slice(0, 10);

/**
 * The next review of a question. `last` is the saved row, or undefined the first time.
 * Rating again on the same day replaces that day's rating: it starts again from the gap before it.
 */
const nextReview = (last, rating, today) => {
  const again = last?.last_on === today;
  const base = last ? (again ? last.base_days : last.interval_days) : 0;
  const gap = { hard: 1, okay: Math.max(3, base * 2), easy: Math.max(7, Math.round(base * 2.5)) }[rating];
  const interval = Math.min(MAX_DAYS, gap);
  return { rating, base_days: base, interval_days: interval, times: (last?.times || 0) + (again ? 0 : 1), last_on: today, due_on: addDays(today, interval) };
};

/** The visitor's own date. It may differ from the server's by one day because of time zones, not more. */
const checkToday = (text, now = Date.now()) => (
  typeof text === 'string' && isDate(text) && Math.abs(Date.parse(text) - Date.parse(new Date(now).toISOString().slice(0, 10))) <= 864e5 ? text : null
);

module.exports = { RATINGS, addDays, nextReview, checkToday };
