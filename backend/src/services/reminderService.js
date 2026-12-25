// Once a day: what is waiting in the workspace, as a notification and, when wanted, an email.
// On free Render the server sleeps, so it also looks when it wakes up: a late reminder is better than none.
const { pool } = require('../config/database');
const { localTime, nextDay } = require('../utils/localTime');
const { createAndSendNotification } = require('./notificationService');
const { isMailConfigured, sendReminderEmail } = require('./mailService');

const PLAN_DAYS = 42; // the same as in the frontend (features/daily-prep/utils/prep.js)
const EVERY_MS = 10 * 60 * 1000;

const names = (rows, key) => `${rows.slice(0, 3).map((r) => r[key]).join(', ')}${rows.length > 3 ? ` and ${rows.length - 3} more` : ''}`;
const count = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

/** { title, lines } for one day, or null when nothing is waiting. */
const buildReminder = async (userId, { day, timeZone }, now = new Date()) => {
  const [tasks, jobs, doneDays, reviews] = await Promise.all([
    pool.query(
      `SELECT title, to_char(due_date, 'YYYY-MM-DD') AS due FROM todos
       WHERE user_id = $1 AND status IS DISTINCT FROM 'done' AND due_date <= $2 ORDER BY due_date, created_at`, [userId, day]),
    pool.query(
      `SELECT company, to_char(follow_up_on, 'YYYY-MM-DD') AS follow_up, interview_at FROM job_applications
       WHERE user_id = $1 AND stage <> 'rejected' ORDER BY interview_at NULLS LAST, follow_up_on`, [userId]),
    pool.query('SELECT plan_day FROM prep_days WHERE user_id = $1 AND completed_on IS NOT NULL', [userId]),
    pool.query(
      `SELECT count(*)::int AS n FROM prep_reviews r WHERE user_id = $1 AND due_on <= $2 AND (question_key NOT LIKE 'own:%'
         OR EXISTS (SELECT 1 FROM interview_questions q WHERE q.user_id = r.user_id AND q.is_mastered IS NOT TRUE AND 'own:' || q.id::text = r.question_key))`, [userId, day]),
  ]);

  const overdue = tasks.rows.filter((t) => t.due < day);
  const today = tasks.rows.filter((t) => t.due === day);
  const followUps = jobs.rows.filter((j) => j.follow_up && j.follow_up <= day);
  const interviews = jobs.rows.filter((j) => j.interview_at && j.interview_at > now)
    .map((j) => ({ company: j.company, at: j.interview_at, on: localTime(j.interview_at, timeZone).day }))
    .filter((j) => j.on === day || j.on === nextDay(day));
  const done = new Set(doneDays.rows.map((r) => r.plan_day));
  const planDay = Array.from({ length: PLAN_DAYS }, (_, i) => i + 1).find((n) => !done.has(n));
  const time = (date) => date.toLocaleTimeString('en-IN', { timeZone, hour: 'numeric', minute: '2-digit' });

  const lines = [
    ...interviews.map((j) => `Interview at ${j.company} ${j.on === day ? 'today' : 'tomorrow'}, ${time(j.at)}`),
    today.length && `Due today: ${names(today, 'title')}`,
    overdue.length && `${count(overdue.length, 'overdue task')}: ${names(overdue, 'title')}`,
    followUps.length && `Follow up with ${names(followUps, 'company')}`,
    planDay && `Prep: day ${planDay} of ${PLAN_DAYS}`,
    reviews.rows[0].n > 0 && `${count(reviews.rows[0].n, 'question')} to revise`,
  ].filter(Boolean);
  if (!lines.length) return null;

  const waiting = today.length + overdue.length + followUps.length + interviews.length;
  return { title: waiting ? `Your day: ${count(waiting, 'thing')} to do` : 'Your prep for today', lines };
};

/** Marks the day as sent before sending. One UPDATE, so two servers or two checks at once cannot both send. */
const claimDay = async (userId, day) => {
  await pool.query('INSERT INTO user_notification_settings (user_id) VALUES ($1) ON CONFLICT DO NOTHING', [userId]);
  const { rowCount } = await pool.query(
    `UPDATE user_notification_settings SET reminder_sent_on = $2
     WHERE user_id = $1 AND daily_reminder IS NOT FALSE AND (reminder_sent_on IS NULL OR reminder_sent_on < $2)`, [userId, day]);
  return rowCount === 1;
};

const sendDueReminders = async (now = new Date()) => {
  const { rows } = await pool.query(
    `SELECT u.id, u.email, s.reminder_hour, s.reminder_email, s.time_zone FROM users u
     LEFT JOIN user_notification_settings s ON s.user_id = u.id
     WHERE u.role = 'super_admin' AND u.is_active IS NOT FALSE AND s.daily_reminder IS NOT FALSE`);
  for (const user of rows) {
    const local = localTime(now, user.time_zone);
    if (local.hour < (user.reminder_hour ?? 8) || !(await claimDay(user.id, local.day))) continue;
    try {
      const reminder = await buildReminder(user.id, local, now);
      if (!reminder) continue;
      await createAndSendNotification({
        userId: user.id, title: reminder.title, message: `${reminder.lines.join('. ')}.`, type: 'Reminder', sourceType: 'reminder.daily', metadata: { link: '/calendar' },
      });
      // The notification is already there, so a failing mail server only costs the email
      if (user.reminder_email && user.email && isMailConfigured()) {
        await sendReminderEmail({ to: user.email, ...reminder }).catch((err) => console.error('[Reminder] email not sent:', err.message));
      }
    } catch (err) {
      console.error('[Reminder] not sent, trying again later:', err.message);
      await pool.query('UPDATE user_notification_settings SET reminder_sent_on = NULL WHERE user_id = $1', [user.id]).catch(() => {});
    }
  }
};

const startReminders = () => {
  const check = () => sendDueReminders().catch((err) => console.error('[Reminder] check failed:', err.message));
  setTimeout(check, 15000);
  setInterval(check, EVERY_MS);
};

module.exports = { buildReminder, sendDueReminders, startReminders };
