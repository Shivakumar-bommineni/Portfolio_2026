import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import LoadError from '@/components/feedback/LoadError';
import ListSkeleton from '@/components/ui/ListSkeleton';
import useLoader from '@/hooks/useLoader';
import DashSidebar from '@/layouts/sidebar/DashSidebar';
import DashTopbar from '@/layouts/topbar/DashTopbar';
import { jobAPI, prepAPI, projectAPI, todoAPI } from '@/services/api';
import { dayText, todayKey } from '@/utils/taskDates';
import { isGone } from '@/utils/apiError';
import { KINDS, buildEvents, monthDays, shiftMonth, toneOf } from './utils/events';
import './CalendarPage.css';

const WEEK = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const SHOWN = 3; // per day; the rest is in the list beside it
const NAMES = ['tasks', 'job applications', 'projects', 'prep'];

export default function CalendarPage() {
  const today = todayKey();
  const [params, setParams] = useSearchParams();
  const asked = params.get('day');
  const day = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(asked || '') ? asked : today;
  const month = day.slice(0, 7);
  const [off, setOff] = useState(() => new Set()); // kinds that are hidden
  const [data, setData] = useState({ events: [], missing: [] });

  const { loading, error, reload } = useLoader(async () => {
    const results = await Promise.allSettled([todoAPI.getAll(), jobAPI.getAll(), projectAPI.getAll(), prepAPI.get()]);
    if (results.every((r) => r.status === 'rejected')) throw results[0].reason;
    return results;
  }, (results) => {
    const [todos, jobs, projects, prep] = results.map((r) => (r.status === 'fulfilled' ? r.value.data : {}));
    setData({
      events: buildEvents({ todos: todos.todos, jobs: jobs.jobs, projects: projects.projects, prep }),
      missing: NAMES.filter((_, i) => results[i].status === 'rejected' && !isGone(results[i].reason)),
    });
  });

  const byDay = useMemo(() => {
    const days = {};
    data.events.filter((e) => !off.has(e.kind)).forEach((e) => { (days[e.day] ||= []).push(e); });
    return days;
  }, [data.events, off]);
  const go = (next) => setParams(next === today ? {} : { day: next }, { replace: true });
  const turn = (by) => { const next = shiftMonth(month, by); go(next === today.slice(0, 7) ? today : `${next}-01`); };
  const toggle = (kind) => setOff((old) => { const next = new Set(old); if (!next.delete(kind)) next.add(kind); return next; });
  const list = byDay[day] || [];
  const coming = data.events.filter((e) => e.day > day && !e.done && !off.has(e.kind) && e.kind !== 'prep').slice(0, 5);

  return (
    <div className="dash-layout">
      <DashSidebar active="calendar" />
      <div className="dash-main">
        <DashTopbar title="Calendar" subtitle="Tasks, interviews, deadlines and prep" />
        <div className="dash-content">
          {error ? <LoadError error={error} onRetry={reload} what="your calendar" /> : loading && !data.events.length ? <ListSkeleton rows={7} label="Loading your calendar" /> : (
            <>
              {data.missing.length > 0 && <p className="cal-missing" role="status">Not shown because they could not be loaded: {data.missing.join(', ')}. <button type="button" className="ws-text-btn" onClick={reload}>Try again</button></p>}
              <div className="cal">
                <section className="ws-box cal-month" aria-label="Month">
                  <header>
                    <h2 aria-live="polite">{dayText(day, { month: 'long', year: 'numeric' })}</h2>
                    <button type="button" className="ws-text-btn" onClick={() => go(today)} disabled={day === today}>Today</button>
                    <button type="button" className="ws-icon-btn" onClick={() => turn(-1)} aria-label="Previous month"><ChevronLeft size={18} /></button>
                    <button type="button" className="ws-icon-btn" onClick={() => turn(1)} aria-label="Next month"><ChevronRight size={18} /></button>
                  </header>
                  <div className="cal-week" aria-hidden="true">{WEEK.map((w) => <span key={w}>{w}</span>)}</div>
                  <div className="cal-days">
                    {monthDays(month).map((key) => {
                      const events = byDay[key] || [];
                      return (
                        <button key={key} type="button" onClick={() => go(key)} aria-pressed={key === day} aria-current={key === today ? 'date' : undefined}
                          className={`cal-day${key.startsWith(month) ? '' : ' is-other'}`} aria-label={`${dayText(key)}${events.length ? `, ${events.map((e) => e.title).join(', ')}` : ''}`}>
                          <b>{Number(key.slice(8))}</b>
                          <span className="cal-items">
                            {events.slice(0, SHOWN).map((e) => <i key={e.id} className={e.done ? 'is-done' : ''} style={{ '--tone': toneOf(e.kind) }}><span>{e.title}</span></i>)}
                            {events.length > SHOWN && <em>+{events.length - SHOWN}</em>}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                  <div className="cal-kinds" role="group" aria-label="Show">
                    {KINDS.map((k) => <button key={k.key} type="button" style={{ '--tone': k.tone }} aria-pressed={!off.has(k.key)} onClick={() => toggle(k.key)}><i aria-hidden="true" />{k.label}</button>)}
                  </div>
                </section>
                <div className="cal-side">
                  <EventList title={day === today ? 'Today' : dayText(day, { weekday: 'long', day: 'numeric', month: 'long' })} events={list} empty="Nothing on this day." />
                  <EventList title="Coming next" events={coming} dated empty="Nothing planned after this day." />
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

function EventList({ title, events, empty, dated = false }) {
  return (
    <section className="ws-box cal-list" aria-label={title}>
      <h2>{title}</h2>
      {events.length === 0 ? <p>{empty}</p> : (
        <ul>
          {events.map((e) => (
            <li key={e.id}>
              <Link to={e.to} style={{ '--tone': toneOf(e.kind) }}>
                <i aria-hidden="true" />
                <span><b className={e.done ? 'is-done' : ''}>{e.title}</b><small>{dated && e.kind !== 'interview' ? `${dayText(e.day, { weekday: 'short', day: 'numeric', month: 'short' })} · ` : ''}{e.note}</small></span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
