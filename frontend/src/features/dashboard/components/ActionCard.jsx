import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';

/* ── Quick Action Card ── */
export default function ActionCard({ icon, gradient, title, desc, to }) {
  return (
    <Link className="action-card" to={to}>
      <span className="action-card-icon" style={{ background: gradient }} aria-hidden="true">{icon}</span>
      <span className="action-card-title">{title}</span>
      <ChevronRight className="action-card-arrow" size={17} aria-hidden="true" />
      <span className="action-card-desc">{desc}</span>
    </Link>
  );
}
