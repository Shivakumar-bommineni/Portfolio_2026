import { useNavigate } from 'react-router-dom';

/* ── Quick Action Card ── */
export default function ActionCard({ icon, gradient, title, desc, to, onClick }) {
  const navigate = useNavigate();
  return (
    <div className="action-card" onClick={() => onClick ? onClick() : navigate(to)}>
      <div className="action-card-icon" style={{ background: gradient }}>{icon}</div>
      <div className="action-card-body">
        <div className="action-card-title">{title}</div>
        <div className="action-card-desc">{desc}</div>
      </div>
      <div className="action-card-arrow">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
          <polyline points="9 18 15 12 9 6"/>
        </svg>
      </div>
    </div>
  );
}
