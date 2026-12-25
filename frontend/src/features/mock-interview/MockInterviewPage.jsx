import { useMemo, useState } from 'react';
import { Award, Gauge, Mic, Play, Trash2, Trophy } from 'lucide-react';
import ColumnChart from '@/components/charts/ColumnChart';
import LoadError from '@/components/feedback/LoadError';
import ListSkeleton from '@/components/ui/ListSkeleton';
import StatTile from '@/components/ui/StatTile';
import RichText from '@/features/daily-prep/components/RichText';
import { QUESTIONS, SKILLS } from '@/features/daily-prep/content';
import '@/features/daily-prep/DailyPrepPage.css';
import DashCard, { CardEmpty } from '@/features/dashboard/components/DashCard';
import useLoader from '@/hooks/useLoader';
import DashSidebar from '@/layouts/sidebar/DashSidebar';
import DashTopbar from '@/layouts/topbar/DashTopbar';
import { interviewAPI, prepAPI } from '@/services/api';
import { saveErrorText } from '@/utils/apiError';
import deleteItem from '@/utils/deleteItem';
import { dayText, todayKey } from '@/utils/taskDates';
import MockRun from './components/MockRun';
import { ALL, COUNTS, MARKS, OWN, PACES, pick, scoreOf, toneOf } from './utils/mock';
import './MockInterviewPage.css';

const CHART_LAST = 10;

export default function MockInterviewPage() {
  const [mocks, setMocks] = useState([]);
  const [own, setOwn] = useState([]);
  const [setup, setSetup] = useState({ focus: ALL, count: 10, pace: 2 });
  const [run, setRun] = useState(null); // the questions while it runs
  const [result, setResult] = useState(null);
  const [saveState, setSaveState] = useState(''); // '' | 'saving' | 'saved' | message
  const { loading, error, reload } = useLoader(
    () => Promise.all([prepAPI.getMocks(), interviewAPI.getAll().catch(() => null)]),
    ([list, questions]) => {
      setMocks(list.data.mocks || []);
      setOwn((questions?.data.questions || []).filter((q) => q.answer?.trim()).map((q) => ({ key: q.id, question: q.question, answer: q.answer, skill: q.category || 'General' })));
    },
  );

  const pool = useMemo(() => (setup.focus === ALL ? [...QUESTIONS, ...own] : setup.focus === OWN ? own : QUESTIONS.filter((q) => q.skill === setup.focus)), [setup.focus, own]);
  const count = Math.min(setup.count, pool.length);
  const start = () => { setResult(null); setSaveState(''); setRun(pick(pool, count)); window.scrollTo({ top: 0 }); };

  const save = async (r) => {
    setSaveState('saving');
    try {
      const { data } = await prepAPI.addMock({ focus: r.focus, total: r.questions.length, score: r.score, minutes: r.minutes, today: todayKey() });
      setMocks((old) => [data.mock, ...old]);
      setSaveState('saved');
    } catch (err) { setSaveState(saveErrorText(err, 'save the score')); }
  };
  const end = ({ marks, minutes, timeUp }) => {
    const r = { questions: run, marks, minutes, timeUp, score: scoreOf(marks), focus: setup.focus };
    setRun(null); setResult(r); save(r);
    window.scrollTo({ top: 0 });
  };
  const remove = async (m) => { if (await deleteItem('Delete this result?', () => prepAPI.deleteMock(m.id))) setMocks((old) => old.filter((x) => x.id !== m.id)); };

  const best = mocks.reduce((top, m) => Math.max(top, m.score), 0);
  const chart = mocks.slice(0, CHART_LAST).reverse().map((m) => ({ key: m.id, label: dayText(m.taken_on, { day: 'numeric', month: 'short' }), title: dayText(m.taken_on), value: m.score, details: `${m.focus}, ${m.total} questions` }));
  const review = result ? result.questions.map((q, i) => ({ ...q, mark: result.marks[i] })).filter((q) => q.mark !== 'good') : [];

  return (
    <div className="dash-layout">
      <DashSidebar active="mock" />
      <div className="dash-main">
        <DashTopbar title="Mock Interview" subtitle="Random questions against the clock" />
        <div className="dash-content">
          {run ? <MockRun questions={run} minutes={run.length * setup.pace} onEnd={end} /> : (
            <>
              {result && (
                <section className="ws-box mock-result" aria-label="Your result">
                  <div className="mock-score" style={{ '--tone': toneOf(result.score), '--part': result.score }}><b>{result.score}%</b></div>
                  <div>
                    <h2>{result.timeUp ? 'Time is up' : result.score >= 75 ? 'Well done' : result.score >= 50 ? 'Good start' : 'Keep practising'}</h2>
                    <p>{MARKS.map((m) => `${result.marks.filter((k) => k === m.key).length} ${m.short}`).join(', ')} · {result.minutes} min</p>
                    <p role="status">{saveState === 'saving' ? 'Saving your score…' : saveState === 'saved' ? 'Your score is saved.' : saveState}</p>
                    {!['', 'saving', 'saved'].includes(saveState) && <button type="button" className="btn btn-secondary btn-sm" onClick={() => save(result)}>Save again</button>}
                  </div>
                </section>
              )}
              {review.length > 0 && (
                <section className="ws-box mock-review">
                  <h3 className="ws-group-head">Look at these again</h3>
                  {review.map((q) => (
                    <details key={q.key}>
                      <summary><span>{q.question}</span><span className="ws-chip" style={{ '--tone': MARKS.find((m) => m.key === q.mark).tone }}>{MARKS.find((m) => m.key === q.mark).label}</span></summary>
                      <RichText text={q.answer} />
                    </details>
                  ))}
                </section>
              )}
              <div className="ws-stats mock-stats">
                <StatTile unknown={loading || Boolean(error)} icon={Mic} color="#3b82f6" num={mocks.length} label="Interviews done" />
                <StatTile unknown={loading || Boolean(error)} icon={Trophy} color="#f59e0b" num={best} suffix="%" label="Best score" />
                <StatTile unknown={loading || Boolean(error)} icon={Gauge} color="#10b981" num={mocks[0]?.score || 0} suffix="%" label="Last score" />
              </div>
              <div className="mock-columns">
                <section className="ws-box mock-setup" aria-label="New interview">
                  <h2>New interview</h2>
                  <label><span>Questions about</span>
                    <select className="form-input" value={setup.focus} onChange={(e) => setSetup({ ...setup, focus: e.target.value })}>
                      {[ALL, ...SKILLS, ...(own.length ? [OWN] : [])].map((s) => <option key={s}>{s}</option>)}
                    </select>
                  </label>
                  <label><span>How many</span>
                    <select className="form-input" value={setup.count} onChange={(e) => setSetup({ ...setup, count: Number(e.target.value) })}>
                      {COUNTS.map((n) => <option key={n} value={n}>{n} questions</option>)}
                    </select>
                  </label>
                  <label><span>Time</span>
                    <select className="form-input" value={setup.pace} onChange={(e) => setSetup({ ...setup, pace: Number(e.target.value) })}>
                      {PACES.map(([n, text]) => <option key={n} value={n}>{text}</option>)}
                    </select>
                  </label>
                  <p>{count} question{count === 1 ? '' : 's'} in {count * setup.pace} minutes{count < setup.count ? '. There are no more about this.' : '.'}</p>
                  <button type="button" className="btn btn-primary" onClick={start} disabled={!count}><Play size={17} /> Start</button>
                </section>
                <div className="mock-past">
                  {error ? <LoadError compact error={error} onRetry={reload} what="your past scores" /> : loading && !mocks.length ? <ListSkeleton rows={4} label="Loading your scores" /> : (
                    <DashCard title="Your scores" note={chart.length > 1 ? `The last ${chart.length} interviews` : ''}>
                      {mocks.length === 0 ? <CardEmpty>Your first score shows here.</CardEmpty> : (
                        <>
                          {chart.length > 1 && <ColumnChart data={chart} label="Scores in percent" unit="%" />}
                          <ul className="mock-list">
                            {mocks.slice(0, CHART_LAST).map((m) => (
                              <li key={m.id}>
                                <span className="ws-tile" style={{ '--tone': toneOf(m.score) }} aria-hidden="true"><Award size={17} /></span>
                                <span><b>{m.score}% · {m.focus}</b><small>{dayText(m.taken_on)} · {m.total} questions · {m.minutes} min</small></span>
                                <button type="button" className="ws-icon-btn is-danger" onClick={() => remove(m)} aria-label={`Delete the result of ${dayText(m.taken_on)}`} title="Delete"><Trash2 size={15} /></button>
                              </li>
                            ))}
                          </ul>
                        </>
                      )}
                    </DashCard>
                  )}
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
