const DEFAULT_ZONE = 'Asia/Kolkata';

const isZone = (zone) => {
  if (typeof zone !== 'string' || !zone || zone.length > 60) return false;
  try { new Intl.DateTimeFormat('en-CA', { timeZone: zone }); return true; } catch { return false; }
};

/** The day (2026-12-31) and hour (0–23) it is in a time zone. The server itself runs in UTC. */
const localTime = (date = new Date(), zone = DEFAULT_ZONE) => {
  const timeZone = isZone(zone) ? zone : DEFAULT_ZONE;
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', hourCycle: 'h23' })
    .formatToParts(date).map((x) => [x.type, x.value]));
  return { day: `${p.year}-${p.month}-${p.day}`, hour: Number(p.hour), timeZone };
};

const nextDay = (day) => new Date(Date.parse(day) + 864e5).toISOString().slice(0, 10);

module.exports = { DEFAULT_ZONE, isZone, localTime, nextDay };
