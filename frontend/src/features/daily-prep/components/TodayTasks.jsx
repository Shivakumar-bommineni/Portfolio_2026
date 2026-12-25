import { useMemo, useState } from 'react';
import { Check, ChevronDown, ListPlus } from 'lucide-react';
import { todoAPI } from '@/services/api';
import { saveErrorText } from '@/utils/apiError';
import { toast } from '@/utils/toast';
import { PLAN_DAYS, TASKS, dueReviews } from '../utils/prep';
import { problemOf, questionsFor, speakingOf, tasksOf } from '../utils/plan';
import QuestionCard from './QuestionCard';
import RichText from './RichText';
import TopicNote from './TopicNote';

const LEVEL_TONE = { Easy: '#10b981', Medium: '#f59e0b', Hard: '#ef4444' };

/** The four tasks of one plan day. */
export default function TodayTasks({ plan, prep, today, questions, own, notes, saving, onRate, onTask, onNote, onNextDay }) {
  const ticked = prep.days.find((d) => d.plan_day === plan.day)?.tasks || [];
  const [open, setOpen] = useState(() => TASKS.find((t) => !ticked.includes(t)) || '');
  const [extra, setExtra] = useState([]);
  const [adding, setAdding] = useState(false);
  const tasks = tasksOf(plan);
  const reviews = Object.fromEntries(prep.reviews.map((r) => [r.question_key, r]));

  // Chosen once per visit, so a question doesn't jump away when it is rated
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const set = useMemo(() => questionsFor(plan, { reviews: prep.reviews, own, today, known: new Set(Object.keys(questions)) }), [plan, today]);
  const isRated = (key) => reviews[key]?.last_on === today;
  const rated = set.filter(isRated).length;
  const more = dueReviews(prep.reviews, today).map((r) => r.question_key).filter((key) => questions[key] && !set.includes(key) && !extra.includes(key));
  const problem = problemOf(plan);

  const rate = async (key, rating) => {
    if (!(await onRate(key, rating))) return;
    // The last one of the set ticks the task
    if (!ticked.includes('questions') && set.includes(key) && set.every((k) => k === key || isRated(k))) onTask(plan.day, 'questions', true);
  };

  const addTodo = async () => {
    setAdding(true);
    const tag = `prep:day-${plan.day}`;
    try {
      const { data } = await todoAPI.getAll();
      if (data.todos.some((t) => t.tags?.includes(tag) && t.status !== 'done')) toast('This day is already on your Todo Board.', 'success');
      else {
        await todoAPI.create({ title: `Daily prep, day ${plan.day}: ${plan.title}`, description: tasks.map((t) => `- ${t.title}: ${t.note}`).join('\n'), priority: 'medium', status: 'todo', due_date: today, tags: ['prep', tag] });
        toast('Added to your Todo Board.', 'success');
      }
    } catch (err) { toast(saveErrorText(err, 'add the task')); }
    setAdding(false);
  };

  const card = (key) => <QuestionCard key={key} item={questions[key]} review={reviews[key]} today={today} saving={saving.has(key)} onRate={rate} />;
  const body = {
    topic: () => plan.topics.map((t) => (plan.kind === 'lesson'
      ? <TopicNote key={t.slug} topic={t} saved={notes[t.slug]} onSaved={onNote} />
      : <details key={t.slug} className="prep-fold"><summary>{t.title}</summary><TopicNote topic={t} saved={notes[t.slug]} onSaved={onNote} /></details>)),
    questions: () => (
      <>
        <div className="prep-qs">{set.filter((k) => questions[k]).map(card)}{extra.map(card)}</div>
        {more.length > 0 && (
          <button type="button" className="ws-text-btn" onClick={() => setExtra([...extra, ...more.slice(0, 5)])}>
            <ListPlus size={15} /> {more.length} more due for revision
          </button>
        )}
      </>
    ),
    coding: () => (
      <>
        <p className="prep-problem"><b>{problem.title}</b><span className="ws-chip" style={{ '--tone': LEVEL_TONE[problem.level] }}>{problem.level}</span></p>
        <RichText text={problem.text} />
      </>
    ),
    speaking: () => <RichText text={speakingOf(plan)} />,
  };
  const finished = ticked.length === TASKS.length;

  return (
    <section className="ws-box prep-today" aria-label={`Day ${plan.day}`}>
      <header className="prep-today-head">
        <div>
          <small>Day {plan.day} of {PLAN_DAYS} · Week {plan.week}</small>
          <h2>{plan.title}</h2>
          <p>{ticked.length} of {TASKS.length} tasks done · about {tasks.reduce((sum, t) => sum + t.minutes, 0)} minutes</p>
        </div>
        <button type="button" className="ws-text-btn" onClick={addTodo} disabled={adding}><ListPlus size={15} /> Add to Todo</button>
      </header>
      <ul className="prep-tasks">
        {tasks.map((t) => {
          const done = ticked.includes(t.key);
          const shown = open === t.key;
          return (
            <li key={t.key} className={done ? 'is-done' : ''}>
              <div className="prep-task">
                <button type="button" className="prep-tick" role="checkbox" aria-checked={done} aria-label={`Done: ${t.title}`} disabled={saving.has(t.key)} onClick={() => onTask(plan.day, t.key, !done)}>{done && <Check size={15} strokeWidth={3} />}</button>
                <button type="button" className="prep-task-open" aria-expanded={shown} onClick={() => setOpen(shown ? '' : t.key)}>
                  <span><b>{t.title}</b><small>{t.key === 'questions' ? `${rated} of ${set.length} answered today` : t.note}</small></span>
                  <em>{t.minutes} min</em><ChevronDown size={17} aria-hidden="true" />
                </button>
              </div>
              {shown && <div className="prep-task-body">{body[t.key]()}</div>}
            </li>
          );
        })}
      </ul>
      {finished && (
        <footer className="prep-finish" role="status">
          <p><b>Day {plan.day} is done.</b> {plan.day < PLAN_DAYS ? 'The next day is ready when you are.' : 'That was the last day of the plan. Keep revising what is due.'}</p>
          {plan.day < PLAN_DAYS && <button type="button" className="btn btn-primary btn-sm" onClick={onNextDay}>Open day {plan.day + 1}</button>}
        </footer>
      )}
    </section>
  );
}
