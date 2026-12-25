import { Link } from 'react-router-dom';
import { Check } from 'lucide-react';
import BarList from '@/components/charts/BarList';
import DashCard from '@/features/dashboard/components/DashCard';
import { WEEKS } from '../content';
import { PLAN } from '../utils/plan';

/** The six weeks, and how ready you are per skill. */
export default function PlanOverview({ prep, current, ready }) {
  const days = Object.fromEntries(prep.days.map((d) => [d.plan_day, d]));
  return (
    <div className="prep-columns">
      <div className="prep-weeks">
        {WEEKS.map((w, i) => (
          <section key={w.title} className="ws-box" aria-label={`Week ${i + 1}`}>
            <div className="ws-box-head"><strong>Week {i + 1}: {w.title}</strong></div>
            <ol>
              {PLAN.filter((p) => p.week === i + 1).map((p) => {
                const done = Boolean(days[p.day]?.completed_on);
                const started = days[p.day]?.tasks.length;
                return (
                  <li key={p.day}>
                    <Link to={`/prep?day=${p.day}`} className={done ? 'is-done' : ''} aria-current={p.day === current ? 'step' : undefined}>
                      <i>{done ? <Check size={14} strokeWidth={3} aria-label="Done" /> : p.day}</i><span>{p.title}</span>
                      {p.day === current ? <em>Current</em> : !done && started ? <em>{started} of 4</em> : null}
                    </Link>
                  </li>
                );
              })}
            </ol>
          </section>
        ))}
      </div>
      <DashCard title="Readiness by skill" note="Easy counts 100%, okay 60%, hard 25%, not answered yet 0%">
        <BarList rows={ready.skills.map((s) => ({ key: s.skill, label: s.skill, value: s.percent, max: 100, text: `${s.percent}%`, to: `/prep?tab=questions&skill=${encodeURIComponent(s.skill)}` }))} />
      </DashCard>
    </div>
  );
}
