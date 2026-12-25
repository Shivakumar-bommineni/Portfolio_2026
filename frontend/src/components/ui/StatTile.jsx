import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import useCountUp from '@/hooks/useCountUp';

/**
 * Small number card.
 *   to       opens a page, e.g. "/todos?status=open"
 *   onClick  works as a filter button; `active` marks the chosen one
 *   prefix   e.g. "₹", `suffix` e.g. "%"; `unknown` shows a dash when the number could not be loaded
 */
export default function StatTile({ icon: Icon, num, label, hint, color, prefix = '', suffix = '', to, onClick, active, unknown = false }) {
  const shown = useCountUp(num);
  const Tag = to ? Link : onClick ? 'button' : 'div';
  const props = to ? { to } : onClick ? { type: 'button', onClick, 'aria-pressed': Boolean(active) } : {};
  return (
    <Tag className={`ws-stat${to || onClick ? ' is-link' : ''}${active ? ' is-active' : ''}`} style={{ '--tone': color }} {...props}>
      <span className="ws-tile" aria-hidden="true"><Icon size={18} /></span>
      <span className="ws-stat-text">
        <b>{unknown ? '–' : `${prefix}${shown.toLocaleString('en-IN')}${suffix}`}</b>
        <small>{label}</small>
        {hint && !unknown && <em>{hint}</em>}
      </span>
      {to && <ArrowUpRight className="ws-stat-go" size={15} aria-hidden="true" />}
    </Tag>
  );
}
