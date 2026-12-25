const { pool } = require('../config/database');
const { wrapAll } = require('../utils/asyncHandler');
const { RATINGS, checkToday, nextReview } = require('../utils/prepSchedule');

// The questions and notes themselves are in the frontend (features/daily-prep/content). Here is only the progress.
const PLAN_DAYS = 42;
const TASKS = ['topic', 'questions', 'coding', 'speaking'];
const TOPIC_KEY = /^[a-z0-9-]{2,40}:\d{1,2}$/;
const OWN_KEY = /^own:([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/;

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

// Dates are sent as text: a DATE read by the driver becomes a time and can move by a day
const text = (column) => `to_char(${column}, 'YYYY-MM-DD') AS ${column}`;
const REVIEW = `question_key, rating, interval_days, base_days, times, ${text('due_on')}, ${text('last_on')}`;
const DAY = `plan_day, tasks, ${text('started_on')}, ${text('completed_on')}`;

const bad = (res, message) => res.status(400).json({ message });

/** Notes that something was done on this day. The same thing counts once a day. */
const addActivity = async (userId, day, item) => {
  await pool.query(
    `INSERT INTO prep_activity (user_id, day, items) VALUES ($1, $2, ARRAY[$3::text])
     ON CONFLICT (user_id, day) DO UPDATE SET items = array_append(prep_activity.items, $3::text)
     WHERE NOT ($3::text = ANY(prep_activity.items))`,
    [userId, day, item]
  );
};

const activityOf = async (userId, day) => {
  const { rows } = await pool.query('SELECT cardinality(items) AS points FROM prep_activity WHERE user_id=$1 AND day=$2', [userId, day]);
  return { day, points: rows[0]?.points || 0 };
};

exports.getAll = async (req, res) => {
  const id = [req.user.userId];
  const [days, reviews, activity] = await Promise.all([
    pool.query(`SELECT ${DAY} FROM prep_days WHERE user_id=$1 ORDER BY plan_day`, id),
    // Without own questions that were deleted or mastered since: they don't need revision
    pool.query(
      `SELECT ${REVIEW} FROM prep_reviews r WHERE user_id=$1 AND (question_key NOT LIKE 'own:%'
         OR EXISTS (SELECT 1 FROM interview_questions q WHERE q.user_id = r.user_id AND q.is_mastered IS NOT TRUE AND 'own:' || q.id::text = r.question_key))`, id),
    pool.query(
      `SELECT ${text('day')}, cardinality(items) AS points FROM prep_activity
       WHERE user_id=$1 AND day > CURRENT_DATE - 366 AND cardinality(items) > 0 ORDER BY prep_activity.day`, id),
  ]);
  res.json({ days: days.rows, reviews: reviews.rows, activity: activity.rows });
};

/** Rates one question: { rating: 'easy' | 'okay' | 'hard', today: 'YYYY-MM-DD' } */
exports.rate = async (req, res) => {
  const { key } = req.params;
  const { rating } = req.body;
  const { userId } = req.user;
  const today = checkToday(req.body.today);
  if (!today) return bad(res, "The date on this device doesn't look right. Please check it and try again.");
  if (!RATINGS.includes(rating)) return bad(res, 'Choose easy, okay or hard.');
  const own = key.match(OWN_KEY)?.[1];
  if (!own && !TOPIC_KEY.test(key)) return bad(res, 'Unknown question.');
  if (own) {
    const { rows } = await pool.query('SELECT 1 FROM interview_questions WHERE id=$1 AND user_id=$2', [own, userId]);
    if (!rows[0]) return res.status(404).json({ message: 'This question was deleted from Interview Prep.' });
  }
  const { rows: [last] } = await pool.query(`SELECT ${REVIEW} FROM prep_reviews WHERE user_id=$1 AND question_key=$2`, [userId, key]);
  const next = nextReview(last, rating, today);
  const { rows: [review] } = await pool.query(
    `INSERT INTO prep_reviews (user_id, question_key, rating, interval_days, base_days, times, due_on, last_on)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8)
     ON CONFLICT (user_id, question_key) DO UPDATE SET rating=EXCLUDED.rating, interval_days=EXCLUDED.interval_days,
       base_days=EXCLUDED.base_days, times=EXCLUDED.times, due_on=EXCLUDED.due_on, last_on=EXCLUDED.last_on
     RETURNING ${REVIEW}`,
    [userId, key, next.rating, next.interval_days, next.base_days, next.times, next.due_on, next.last_on]
  );
  await addActivity(userId, today, `q:${key}`);
  res.json({ review, activity: await activityOf(userId, today) });
};

/** Ticks or unticks one task of a plan day: { task, done, today }. A day with all four tasks is complete. */
exports.setTask = async (req, res) => {
  const day = Number(req.params.day);
  const { task, done } = req.body;
  const { userId } = req.user;
  const today = checkToday(req.body.today);
  if (!today) return bad(res, "The date on this device doesn't look right. Please check it and try again.");
  if (!Number.isInteger(day) || day < 1 || day > PLAN_DAYS) return bad(res, 'Unknown day.');
  if (!TASKS.includes(task) || typeof done !== 'boolean') return bad(res, 'Unknown task.');

  // One statement each, so two quick ticks cannot overwrite each other
  if (done) {
    await pool.query(
      `INSERT INTO prep_days (user_id, plan_day, tasks, started_on) VALUES ($1, $2, ARRAY[$3::text], $4)
       ON CONFLICT (user_id, plan_day) DO UPDATE SET tasks = array_append(prep_days.tasks, $3::text)
       WHERE NOT ($3::text = ANY(prep_days.tasks))`,
      [userId, day, task, today]
    );
    await addActivity(userId, today, `d${day}:${task}`);
  } else {
    await pool.query('UPDATE prep_days SET tasks = array_remove(tasks, $3::text) WHERE user_id=$1 AND plan_day=$2', [userId, day, task]);
    await pool.query('UPDATE prep_activity SET items = array_remove(items, $3::text) WHERE user_id=$1 AND day=$2', [userId, today, `d${day}:${task}`]);
  }
  const { rows } = await pool.query(
    `UPDATE prep_days SET completed_on = CASE WHEN cardinality(tasks) >= $3::int THEN COALESCE(completed_on, $4::date) END
     WHERE user_id=$1 AND plan_day=$2 RETURNING ${DAY}`,
    [userId, day, TASKS.length, today]
  );
  res.json({ day: rows[0] || { plan_day: day, tasks: [], started_on: null, completed_on: null }, activity: await activityOf(userId, today) });
};

const MOCK = `id, ${text('taken_on')}, focus, total, score, minutes, created_at`;

exports.getMocks = async (req, res) => {
  const { rows } = await pool.query(`SELECT ${MOCK} FROM prep_mocks WHERE user_id=$1 ORDER BY prep_mocks.taken_on DESC, created_at DESC LIMIT 200`, [req.user.userId]);
  res.json({ mocks: rows });
};

/** Result of a mock interview: { focus, total, score (percent), minutes, today } */
exports.addMock = async (req, res) => {
  const { focus, total, score, minutes } = req.body;
  const { userId } = req.user;
  const today = checkToday(req.body.today);
  const whole = (n, min, max) => Number.isInteger(n) && n >= min && n <= max;
  if (!today) return bad(res, "The date on this device doesn't look right. Please check it and try again.");
  if (!whole(total, 1, 100) || !whole(score, 0, 100) || !whole(minutes, 0, 600)) return bad(res, 'The result is not valid.');
  const { rows } = await pool.query(
    `INSERT INTO prep_mocks (user_id, taken_on, focus, total, score, minutes) VALUES ($1,$2,$3,$4,$5,$6) RETURNING ${MOCK}`,
    [userId, today, String(focus || 'All topics').slice(0, 60), total, score, minutes]
  );
  await addActivity(userId, today, `m:${rows[0].id}`); // counts for the streak
  res.status(201).json({ mock: rows[0] });
};

exports.removeMock = async (req, res) => {
  if (UUID.test(req.params.id)) await pool.query('DELETE FROM prep_mocks WHERE id=$1 AND user_id=$2', [req.params.id, req.user.userId]);
  res.json({ success: true });
};

module.exports = wrapAll(exports);
