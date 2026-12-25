import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { CalendarCheck, Flame, Gauge, RotateCcw } from 'lucide-react';
import BarList from '@/components/charts/BarList';
import ColumnChart from '@/components/charts/ColumnChart';
import LoadError from '@/components/feedback/LoadError';
import ListSkeleton from '@/components/ui/ListSkeleton';
import StatTile from '@/components/ui/StatTile';
import DashCard, { CardEmpty } from '@/features/dashboard/components/DashCard';
import useLoader from '@/hooks/useLoader';
import DashSidebar from '@/layouts/sidebar/DashSidebar';
import DashTopbar from '@/layouts/topbar/DashTopbar';
import { interviewAPI, notesAPI, prepAPI } from '@/services/api';
import { saveErrorText } from '@/utils/apiError';
import { dayText } from '@/utils/taskDates';
import { toast } from '@/utils/toast';
import PlanOverview from './components/PlanOverview';
import QuestionList from './components/QuestionList';
import TodayTasks from './components/TodayTasks';
import { noteTag } from './components/TopicNote';
import { QUESTIONS, TOPICS } from './content';
import { EMPTY_PREP, PLAN_DAYS, activityChart, currentDay, dateKey, doneDays, dueReviews, streakOf } from './utils/prep';
import { PLAN, readiness } from './utils/plan';
import './DailyPrepPage.css';

const TABS = [['today', 'Today'], ['questions', 'Questions'], ['plan', 'Plan']];
const putRow = (rows, row, key) => [...rows.filter((r) => r[key] !== row[key]), row];

export default function DailyPrepPage() {
  const [params, setParams] = useSearchParams();
  const [today, setToday] = useState(dateKey);
  const [prep, setPrep] = useState(EMPTY_PREP);
  const [own, setOwn] = useState([]);
  const [notes, setNotes] = useState({}); // edited topic notes by topic
  const [mocks, setMocks] = useState(null); // null: not known to this server
  const [range, setRange] = useState('days');
  const [saving, setSaving] = useState(() => new Set());

  // Your own questions and notes are extras: without them the plan still works
  const { loading, error, reload } = useLoader(
    () => Promise.all([prepAPI.get(), interviewAPI.getAll().catch(() => null), notesAPI.getAll().catch(() => null), prepAPI.getMocks().catch(() => null)]),
    ([progress, questions, saved, scores]) => {
      setMocks(scores?.data.mocks || null);
      setPrep({ ...EMPTY_PREP, ...progress.data });
      setOwn((questions?.data.questions || []).filter((q) => !q.is_mastered).map((q, i) => ({
        key: `own:${q.id}`, question: q.question, answer: q.answer || '', skill: q.category || 'General', topic: 'My question', order: QUESTIONS.length + i,
      })));
      setNotes(Object.fromEntries(TOPICS.map((t) => [t.slug, saved?.data.notes?.find((n) => n.tags?.includes(noteTag(t.slug)))]).filter(([, n]) => n)));
      if (!questions || !saved) toast("Your own questions or notes couldn't be loaded, so only the built-in ones are shown.");
    },
  );

  // Left open overnight: a new day starts when you come back
  useEffect(() => {
    const check = () => { if (document.visibilityState === 'visible') setToday(dateKey()); };
    document.addEventListener('visibilitychange', check);
    return () => document.removeEventListener('visibilitychange', check);
  }, []);

  const questions = useMemo(() => Object.fromEntries([...QUESTIONS, ...own].map((q) => [q.key, q])), [own]);
  const ready = useMemo(() => readiness(prep.reviews), [prep.reviews]);
  const current = currentDay(prep.days, today);
  const asked = Number(params.get('day'));
  // The day stays open after its last tick; it changes with the address, the date or a reload
  const [opened, setOpened] = useState(null);
  useEffect(() => { if (!loading) setOpened(currentDay(prep.days, today)); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [loading, today]);
  const day = PLAN.some((p) => p.day === asked) ? asked : opened || current;
  const tab = TABS.some(([key]) => key === params.get('tab')) ? params.get('tab') : 'today';
  const due = dueReviews(prep.reviews, today).filter((r) => questions[r.question_key]).length;

  const save = async (name, request, apply) => {
    setSaving((old) => new Set(old).add(name));
    try {
      const { data } = await request();
      setPrep((old) => ({ ...apply(old, data), activity: putRow(old.activity, data.activity, 'day') }));
      return true;
    } catch (err) {
      toast(saveErrorText(err, 'save this'));
      return false;
    } finally {
      setSaving((old) => { const next = new Set(old); next.delete(name); return next; });
    }
  };
  const rate = (key, rating) => save(key, () => prepAPI.rate(key, rating, today), (old, d) => ({ ...old, reviews: putRow(old.reviews, d.review, 'question_key') }));
  const setTask = (n, task, done) => save(task, () => prepAPI.setTask(n, task, done, today), (old, d) => ({ ...old, days: putRow(old.days, d.day, 'plan_day') }));
  const changeNote = (slug, note) => setNotes((old) => { const next = { ...old }; if (note) next[slug] = note; else delete next[slug]; return next; });
  const unknown = Boolean(error) || loading;

  return (
    <div className="dash-layout">
      <DashSidebar active="prep" />
      <div className="dash-main">
        <DashTopbar title="Daily Prep" subtitle="One hour a day, six weeks, for your next interview" />
        <div className="dash-content">
          <div className="ws-stats">
            <StatTile unknown={unknown} icon={CalendarCheck} color="#3b82f6" num={doneDays(prep.days)} label={`of ${PLAN_DAYS} days done`} to="/prep?tab=plan" />
            <StatTile unknown={unknown} icon={Flame} color="#f59e0b" num={streakOf(prep.activity, today)} label="Day streak" />
            <StatTile unknown={unknown} icon={Gauge} color="#10b981" num={ready.total} suffix="%" label="Interview ready" to="/prep?tab=plan" />
            <StatTile unknown={unknown} icon={RotateCcw} color="#8b5cf6" num={due} label="Due for revision" to="/prep?tab=questions&status=due" />
          </div>

          <div className="ws-seg prep-seg" role="group" aria-label="View">
            {TABS.map(([key, label]) => <button key={key} type="button" aria-pressed={tab === key} onClick={() => setParams(key === 'today' ? {} : { tab: key })}>{label}</button>)}
          </div>

          {loading ? <ListSkeleton rows={5} label="Loading your plan" /> : error ? <LoadError error={error} onRetry={reload} what="your plan" /> : (
            <>
              {tab === 'today' && (
                <div className="prep-columns">
                  <TodayTasks key={`${day}-${today}`} plan={PLAN[day - 1]} prep={prep} today={today} questions={questions} own={own} notes={notes} saving={saving}
                    onRate={rate} onTask={setTask} onNote={changeNote} onNextDay={() => { setParams({ day: String(day + 1) }); window.scrollTo({ top: 0, behavior: 'smooth' }); }} />
                  <div className="prep-side">
                    <DashCard title="Your activity" tools={(
                      <div className="ws-seg" role="group" aria-label="Period">
                        {[['days', '7 days'], ['weeks', '8 weeks']].map(([key, label]) => <button key={key} type="button" aria-pressed={range === key} onClick={() => setRange(key)}>{label}</button>)}
                      </div>
                    )}>
                      <ColumnChart key={range} data={activityChart(prep.activity, today, range)} label="Tasks and questions done" unit="done" />
                    </DashCard>
                    {mocks && (
                      <DashCard title="Mock interview" note="Random questions against the clock" to="/mock-interview">
                        {mocks.length === 0 ? <CardEmpty>No score yet. Try one with 5 questions.</CardEmpty> : (
                          <ul className="prep-mocks">{mocks.slice(0, 3).map((m) => <li key={m.id}><b>{m.score}%</b><span>{m.focus}, {m.total} questions</span><small>{dayText(m.taken_on, { day: 'numeric', month: 'short' })}</small></li>)}</ul>
                        )}
                      </DashCard>
                    )}
                    <DashCard title="Weakest topics" note="From your own ratings">
                      {ready.weakest.length === 0 ? <CardEmpty>Rate some questions and your weak spots show up here.</CardEmpty> : (
                        <BarList rows={ready.weakest.map((t) => ({ key: t.slug, label: t.title, value: t.percent, max: 100, text: `${t.percent}%`, to: `/prep?day=${PLAN.find((p) => p.topic?.slug === t.slug).day}` }))} />
                      )}
                    </DashCard>
                  </div>
                </div>
              )}
              {tab === 'questions' && <QuestionList questions={questions} prep={prep} today={today} saving={saving} onRate={rate} />}
              {tab === 'plan' && <PlanOverview prep={prep} current={current} ready={ready} />}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
