import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';

/** A titled box on the dashboard. `to` adds a "View all" link, `tools` other controls. */
export default function DashCard({ title, note, to, tools, wide = false, children }) {
  return (
    <section className={`ws-box dsh-card${wide ? ' is-wide' : ''}`} aria-label={title}>
      <header>
        <div><h2>{title}</h2>{note && <p>{note}</p>}</div>
        {tools}
        {to && <Link className="ws-text-btn" to={to} aria-label={`View all: ${title}`}>View all <ArrowRight size={15} /></Link>}
      </header>
      {children}
    </section>
  );
}

export function CardEmpty({ children }) {
  return <p className="dsh-empty">{children}</p>;
}
