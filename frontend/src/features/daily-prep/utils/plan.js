import { QUESTIONS, SKILLS, TOPICS, WEEKS } from '../content';
import { TASKS, dueReviews } from './prep';

const WORTH = { easy: 1, okay: 0.6, hard: 0.25 };
const RATING_ORDER = { hard: 0, okay: 1, easy: 2 };

/** Seven days a week: five topics, a mock test and a revision day. */
export const PLAN = WEEKS.flatMap((w, i) => {
  const first = i * 7 + 1;
  const about = (kind, name) => ({ kind, title: `Week ${i + 1} ${name}`, week: i + 1, topics: w.topics });
  return [
    ...w.topics.map((t, d) => ({ day: first + d, week: i + 1, kind: 'lesson', title: t.title, topic: t, topics: [t] })),
    { day: first + 5, ...about('mock', 'mock test') },
    { day: first + 6, ...about('revision', 'revision') },
  ];
});

const names = (topics) => topics.map((t) => t.title).join('; ');
const pick = (plan) => plan.topics[plan.week % plan.topics.length];

/** Title, minutes and text of the four tasks. All days have the same four, only the wording differs. */
export const tasksOf = (plan) => {
  const { kind, topic } = plan;
  const text = {
    lesson: () => [
      ['Read the topic', 15, topic.title],
      ['Answer the questions', 20, 'Say your answer aloud before you look'],
      ['Solve one coding problem', 20, topic.problem.title],
      ['Say one answer aloud', 5, 'As if you were in the interview'],
    ],
    mock: () => [
      ['Look over the week', 10, names(plan.topics)],
      ['Mock test: 10 questions', 25, 'Without looking at your notes'],
      ['Coding with a 20-minute limit', 20, pick(plan).problem.title],
      ['Explain one topic aloud', 5, 'Without notes, in two minutes'],
    ],
    revision: () => [
      ['Read your weakest topic again', 15, names(plan.topics)],
      ['Revise 10 questions', 25, 'The hard ones and those that are due'],
      ['Solve a problem again', 15, 'Write it from memory'],
      ['Repeat your weakest answer', 5, 'Record it and listen once'],
    ],
  }[kind]();
  return TASKS.map((key, i) => ({ key, title: text[i][0], minutes: text[i][1], note: text[i][2] }));
};

export const problemOf = (plan) => (plan.kind === 'lesson' ? plan.topic : pick(plan)).problem;
export const speakingOf = (plan) => (plan.kind === 'lesson' ? plan.topic : pick(plan)).speaking;

const byKey = (reviews) => Object.fromEntries(reviews.map((r) => [r.question_key, r]));
const mostUrgent = (a, b) => RATING_ORDER[a.rating] - RATING_ORDER[b.rating] || a.due_on.localeCompare(b.due_on) || a.question_key.localeCompare(b.question_key);

/**
 * The questions of one day, as a list of keys. It gives the same set after a reload: questions rated today stay in it,
 * although their next date is in the future. `known` are all keys that exist.
 */
export const questionsFor = (plan, { reviews, own, today, known }) => {
  const rated = byKey(reviews);
  const exists = (r) => known.has(r.question_key);
  const doneToday = reviews.filter((r) => r.last_on === today && exists(r)).map((r) => r.question_key).sort();
  const due = dueReviews(reviews, today).filter(exists).sort(mostUrgent).map((r) => r.question_key);
  const fill = (base, others, size) => [...new Set([...base, ...others])].slice(0, size);
  const ofPlan = plan.topics.flatMap((t) => t.questions.map((q) => q.key));

  if (plan.kind === 'lesson') {
    const newOwn = own.filter((q) => !rated[q.key]).map((q) => q.key);
    // One more than the topic has: a question to revise, or else a new one of your own
    return fill(ofPlan, [...doneToday, ...due, ...newOwn], ofPlan.length + 1);
  }
  if (plan.kind === 'mock') return plan.topics.flatMap((t) => [t.questions[plan.week % 4], t.questions[(plan.week + 2) % 4]].map((q) => q.key));
  const weak = [...ofPlan].sort((a, b) => (WORTH[rated[a]?.rating] || 0) - (WORTH[rated[b]?.rating] || 0));
  return fill(doneToday, [...due, ...weak], 10);
};

const average = (questions, rated) => (questions.length ? questions.reduce((sum, q) => sum + (WORTH[rated[q.key]?.rating] || 0), 0) / questions.length : 0);

/** How ready you are, 0 to 100: easy counts 100%, okay 60%, hard 25%, not answered yet 0. */
export const readiness = (reviews) => {
  const rated = byKey(reviews);
  const percent = (questions) => Math.round(average(questions, rated) * 100);
  return {
    total: percent(QUESTIONS),
    skills: SKILLS.map((skill) => ({ skill, percent: percent(QUESTIONS.filter((q) => q.skill === skill)) })),
    // Only topics that were started: the others are not weak, just not learned yet
    weakest: TOPICS.map((t) => ({ slug: t.slug, title: t.title, skill: t.skill, started: t.questions.some((q) => rated[q.key]), percent: percent(t.questions.filter((q) => rated[q.key])) }))
      .filter((t) => t.started && t.percent < 100).sort((a, b) => a.percent - b.percent).slice(0, 4),
  };
};
