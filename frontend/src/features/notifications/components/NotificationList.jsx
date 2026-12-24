import { AlertTriangle, Bell, BookOpen, Briefcase, CheckCircle2, ChevronRight, ListChecks, Mail, ShieldAlert, Trash2 } from 'lucide-react';
import { daysAgo, fullDate, timeAgo } from '@/utils/timeAgo';
import { getNotificationLink } from '../utils/notificationLinks';

/** Icon and colour by what the notification is about. */
const lookOf = (n) => {
  if (n.type === 'Security' || n.source_type === 'auth.security') return [ShieldAlert, '#f59e0b'];
  if (n.type === 'Warning') return [AlertTriangle, '#ef4444'];
  if (n.type === 'Approval') return [CheckCircle2, '#10b981'];
  const link = getNotificationLink(n);
  if (link.startsWith('/messages')) return [Mail, '#3b82f6'];
  if (link === '/learning') return [BookOpen, '#8b5cf6'];
  if (link === '/todos') return [ListChecks, '#10b981'];
  if (link === '/projects') return [Briefcase, '#f59e0b'];
  return [Bell, '#3b82f6'];
};

function When({ iso }) {
  return <time className="ntf-when" dateTime={iso || undefined} title={fullDate(iso)}>{timeAgo(iso)}</time>;
}

function NotificationRow({ item, onOpen, onRemove, compact }) {
  const [Icon, tone] = lookOf(item);
  return (
    <li className={`ntf-item${item.is_read ? '' : ' is-unread'}${compact ? ' is-compact' : ''}`}>
      <button type="button" className="ntf-row" onClick={() => onOpen(item)}>
        <span className="ws-tile" style={{ '--tone': tone }} aria-hidden="true"><Icon size={18} /></span>
        <span className="ntf-text">
          <span className="ntf-title">{item.title}{!item.is_read && <span className="ws-sr">, unread</span>}</span>
          <span className="ntf-message">{item.message}</span>
        </span>
        <span className="ntf-side">
          <span className="ntf-dot" aria-hidden="true" />
          <When iso={item.created_at} />
          <ChevronRight className="ntf-go" size={16} aria-hidden="true" />
        </span>
      </button>
      {onRemove && (
        <button type="button" className="ws-icon-btn is-danger" onClick={() => onRemove(item.id)} title="Dismiss notification" aria-label={`Dismiss: ${item.title}`}>
          <Trash2 size={16} />
        </button>
      )}
    </li>
  );
}

/** Rows under "Today" and "Earlier"; the same in the bell and on the Notifications page. */
export default function NotificationList({ items, onOpen, onRemove, compact = false }) {
  const groups = [
    ['Today', items.filter((n) => daysAgo(n.created_at) <= 0)],
    ['Earlier', items.filter((n) => daysAgo(n.created_at) > 0)],
  ];
  return groups.filter(([, list]) => list.length > 0).map(([label, list]) => (
    <section key={label} aria-label={label}>
      <h3 className="ws-group-head">{label}</h3>
      <ul className="ntf-list">
        {list.map((n) => <NotificationRow key={n.id} item={n} onOpen={onOpen} onRemove={onRemove} compact={compact} />)}
      </ul>
    </section>
  ));
}
