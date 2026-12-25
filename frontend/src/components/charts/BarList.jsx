import { Link } from 'react-router-dom';

const Row = ({ to, children }) => (to ? <Link to={to}>{children}</Link> : <div>{children}</div>);

/** Horizontal bars with their numbers. rows: [{ key, label, value, max, text, to }]; a row with `to` opens that page. */
export default function BarList({ rows, color = 'var(--chart-1)' }) {
  return (
    <ul className="cht-bars">
      {rows.map((r, i) => (
        <li key={r.key}>
          <Row {...(r.to && { to: r.to })}>
            <span className="cht-bars-top"><span>{r.label}</span><b>{r.text}</b></span>
            <span className="cht-track" style={{ '--c': color }}><i style={{ width: `${r.max > 0 ? Math.min(100, (r.value / r.max) * 100) : 0}%`, animationDelay: `${i * 60}ms` }} /></span>
          </Row>
        </li>
      ))}
    </ul>
  );
}
