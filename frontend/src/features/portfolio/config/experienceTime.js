const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];

/** "Apr 2026" → months since year 0. "Present" → now, with the part of this month. A year alone → null. */
const toMonths = (text) => {
  const s = String(text || "").trim().toLowerCase();
  if (/present|current|now/.test(s)) {
    const d = new Date();
    return d.getFullYear() * 12 + d.getMonth() + (d.getDate() - 1) / 30;
  }
  const m = MONTHS.indexOf(s.slice(0, 3));
  const y = s.match(/\d{4}/);
  return m < 0 || !y ? null : Number(y[0]) * 12 + m;
};

const monthsOf = (exp) => {
  const from = toMonths(exp?.startDate);
  const to = toMonths(exp?.endDate);
  return from === null || to === null || to <= from ? null : to - from;
};

/** "1 yr 1 mo", or "" when the dates have no months. */
export const durationText = (exp) => {
  const total = monthsOf(exp);
  if (total === null) return "";
  const all = Math.max(1, Math.floor(total));
  const y = Math.floor(all / 12);
  const m = all % 12;
  return [y && `${y} yr${y > 1 ? "s" : ""}`, m && `${m} mo${m > 1 ? "s" : ""}`].filter(Boolean).join(" ");
};

export const isCurrent = (exp) => /present|current/i.test(exp?.endDate || "");

/** Years in jobs, one decimal, rounded down. Internships and training do not count. */
export const jobYears = (experience = []) => {
  const months = experience.filter((e) => !/intern|trainee/i.test(e?.role || "")).reduce((sum, e) => sum + (monthsOf(e) || 0), 0);
  return Math.floor((months / 12) * 10) / 10;
};
