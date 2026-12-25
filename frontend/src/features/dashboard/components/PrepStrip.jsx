import { Link } from 'react-router-dom';
import { ArrowRight, Target } from 'lucide-react';
import { PLAN_DAYS, TASKS, currentDay, dateKey, doneDays, dueReviews, streakOf } from '@/features/daily-prep/utils/prep';

/** Today's interview prep in one line. Hidden when it could not be loaded. */
export default function PrepStrip({ prep }) {
  if (!prep?.days) return null;
  const today = dateKey();
  const day = currentDay(prep.days, today);
  const done = prep.days.find((d) => d.plan_day === day)?.tasks.length || 0;
  const due = dueReviews(prep.reviews, today).length;
  const streak = streakOf(prep.activity, today);
  const facts = [`${done} of ${TASKS.length} tasks done`, due > 0 && `${due} to revise`, streak > 0 && `${streak}-day streak`].filter(Boolean);
  return (
    <Link to="/prep" className="prep-strip">
      <span className="ws-tile" style={{ '--tone': '#8b5cf6' }} aria-hidden="true"><Target size={18} /></span>
      <span className="prep-strip-text"><b>Daily Prep: day {day} of {PLAN_DAYS}</b><small>{facts.join(' · ')}</small></span>
      <span className="prep-strip-bar" role="img" aria-label={`${doneDays(prep.days)} of ${PLAN_DAYS} days done`}><i style={{ width: `${(doneDays(prep.days) / PLAN_DAYS) * 100}%` }} /></span>
      <span className="prep-strip-go">{done === 0 ? 'Start' : done === TASKS.length ? 'Open' : 'Continue'} <ArrowRight size={15} aria-hidden="true" /></span>
    </Link>
  );
}
