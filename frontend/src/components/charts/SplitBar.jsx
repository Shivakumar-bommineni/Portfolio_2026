import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';

/** One whole split into parts, with the legend as links. parts: [{ key, label, value, color, to }] */
export default function SplitBar({ parts, label }) {
  const total = parts.reduce((sum, p) => sum + p.value, 0);
  return (
    <>
      <div className="cht-split" role="img" aria-label={`${label}: ${parts.map((p) => `${p.label} ${p.value}`).join(', ')}`}>
        {parts.filter((p) => p.value > 0).map((p) => <i key={p.key} title={`${p.label}: ${p.value} (${Math.round((p.value / total) * 100)}%)`} style={{ flexGrow: p.value, background: p.color }} />)}
      </div>
      <ul className="cht-legend">
        {parts.map((p) => (
          <li key={p.key}><Link to={p.to}><i style={{ background: p.color }} /><span>{p.label}</span><b>{p.value}</b><ChevronRight size={15} aria-hidden="true" /></Link></li>
        ))}
      </ul>
    </>
  );
}
