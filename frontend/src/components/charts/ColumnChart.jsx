import { useState } from 'react';

/** A round number at or above the largest value, that splits into two whole steps. */
const niceMax = (value) => {
  const unit = 10 ** Math.floor(Math.log10(Math.max(value, 1)));
  const top = [1, 2, 4, 6, 8, 10].map((n) => n * unit).find((n) => n >= value);
  return Math.max(2, top);
};

/** Columns over time. data: [{ key, label, title, value, details }]; hover, touch or the arrow keys show the details. `unit` is the word after the number. */
export default function ColumnChart({ data, label, unit = 'added' }) {
  const [at, setAt] = useState(null);
  const top = niceMax(Math.max(...data.map((d) => d.value)));
  const tip = at !== null && data[at];
  const move = (e) => {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (!step) return;
    e.preventDefault();
    setAt((now) => Math.min(data.length - 1, Math.max(0, (now ?? (step > 0 ? -1 : data.length)) + step)));
  };
  return (
    <div className="cht" role="group" tabIndex={0} aria-label={`${label}. Use the left and right arrow keys to read the values.`}
      onKeyDown={move} onPointerLeave={() => setAt(null)} onBlur={() => setAt(null)}>
      <div className="cht-plot">
        {[top, top / 2, 0].map((n) => <span key={n} className="cht-grid" style={{ bottom: `${(n / top) * 100}%` }}><i>{n}</i></span>)}
        <div className="cht-cols">
          {data.map((d, i) => (
            <div key={d.key} className={`cht-col${at === i ? ' is-on' : ''}`} onPointerEnter={() => setAt(i)} onPointerDown={() => setAt(i)}>
              <span style={{ height: `${(d.value / top) * 100}%`, animationDelay: `${i * 30}ms` }} />
            </div>
          ))}
        </div>
        {tip && (
          <div className="cht-tip" role="status" style={{ '--x': `${((at + 0.5) / data.length) * 100}%`, '--shift': `${-((at + 0.5) / data.length) * 100}%` }}>
            <b>{tip.value} {unit}</b><span>{tip.title}</span>{tip.details && <span>{tip.details}</span>}
          </div>
        )}
      </div>
      <div className="cht-x" aria-hidden="true">{data.map((d) => <span key={d.key}>{d.label}</span>)}</div>
    </div>
  );
}
