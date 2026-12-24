// Reads the paging and filter values that the owner's lists send (?page, ?size, ?search, ?since).
const between = (value, fallback, min, max) => Math.min(Math.max(parseInt(value, 10) || fallback, min), max);

const pageOf = (q) => between(q.page, 1, 1, 100000);
const sizeOf = (value, fallback) => between(value, fallback, 1, 100);

/** Text for ILIKE; '' when nothing is searched. % and _ typed by the user are ordinary characters. */
const searchOf = (q) => {
  const text = typeof q.search === 'string' ? q.search.trim().slice(0, 100) : '';
  return text && `%${text.replace(/[\\%_]/g, '\\$&')}%`;
};

/** ?since=7 means the last 7 days; null means any time. */
const sinceOf = (q) => (/^\d{1,4}$/.test(q.since || '') ? Number(q.since) : null);

module.exports = { pageOf, sizeOf, searchOf, sinceOf };
