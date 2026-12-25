import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { daysUntil } from '../utils/prep';
import RichText from './RichText';

const RATINGS = [['easy', 'Easy'], ['okay', 'Okay'], ['hard', 'Hard']];
export const TONE = { easy: '#10b981', okay: '#f59e0b', hard: '#ef4444' };

const nextText = (review, today) => {
  const days = daysUntil(review.due_on, today);
  if (days <= 0) return 'Due for revision';
  return days === 1 ? 'Comes back tomorrow' : `Comes back in ${days} days`;
};

/** A question: think first, open the answer, then say how it went. */
export default function QuestionCard({ item, review, today, saving, onRate }) {
  const [open, setOpen] = useState(false);
  const doneToday = review?.last_on === today;
  return (
    <article className={`prep-q${doneToday ? ' is-done' : ''}`}>
      <button type="button" className="prep-q-head" aria-expanded={open} onClick={() => setOpen(!open)}>
        <span>
          <b>{item.question}</b>
          <small>{item.skill} · {item.topic}{review && ` · ${nextText(review, today)}`}</small>
        </span>
        {review && <span className="ws-chip" style={{ '--tone': TONE[review.rating] }}>{RATINGS.find(([key]) => key === review.rating)?.[1]}</span>}
        <ChevronDown size={17} aria-hidden="true" />
      </button>
      {open && (
        <div className="prep-q-body">
          {item.answer ? <RichText text={item.answer} /> : <p className="prep-muted">No answer yet. Add one in Interview Prep.</p>}
          <div className="prep-rate" role="group" aria-label="How well did you know it?">
            <span>How well did you know it?</span>
            {RATINGS.map(([key, label]) => (
              <button key={key} type="button" style={{ '--tone': TONE[key] }} aria-pressed={doneToday && review.rating === key} disabled={saving} onClick={() => onRate(item.key, key)}>{label}</button>
            ))}
          </div>
        </div>
      )}
    </article>
  );
}
