import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Bell, CheckCheck, CheckCircle2, X } from 'lucide-react';
import { useNotifications } from '@/context/NotificationContext';
import useMediaQuery, { PHONE } from '@/hooks/useMediaQuery';
import ListSkeleton from '@/components/ui/ListSkeleton';
import LoadError from '@/components/feedback/LoadError';
import Sheet from '@/components/ui/Sheet';
import NotificationList from './NotificationList';
import { getNotificationLink } from '../utils/notificationLinks';

const LATEST = 9;

/** The bell in the top bar: a dropdown on computers and tablets, a bottom sheet on phones. */
export default function NotificationBell() {
  const { notifications, unreadCount, loading, loadError, fetchNotifications, markRead, markAllRead } = useNotifications();
  const phone = useMediaQuery(PHONE);
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const wrap = useRef(null);
  const bell = useRef(null);

  useEffect(() => {
    if (!open || phone) return undefined;
    const away = (e) => { if (!wrap.current?.contains(e.target)) setOpen(false); };
    document.addEventListener('pointerdown', away);
    return () => document.removeEventListener('pointerdown', away);
  }, [open, phone]);

  const openItem = (item) => {
    if (!item.is_read) markRead(item.id);
    setOpen(false);
    navigate(getNotificationLink(item) || '/notifications');
  };
  const viewAll = () => { setOpen(false); navigate('/notifications'); };

  const total = notifications.length;
  const badge = unreadCount > 0 && <span className="ws-badge">{unreadCount} unread</span>;
  const markAll = unreadCount > 0 && (
    <button type="button" className="ws-text-btn" onClick={markAllRead}><CheckCheck size={16} /> Mark all read</button>
  );
  const body = total > 0 ? <NotificationList compact items={notifications.slice(0, LATEST)} onOpen={openItem} />
    : loadError ? <LoadError compact error={loadError} onRetry={fetchNotifications} what="your notifications" />
    : loading ? <ListSkeleton rows={3} label="Loading notifications" />
    : (
      <div className="ws-empty">
        <span className="ws-tile" style={{ '--tone': '#10b981' }}><CheckCircle2 size={20} /></span>
        <b>You're all caught up</b><p>New alerts show here.</p>
      </div>
    );
  const foot = (
    <>
      <span className="ntf-count">{total > LATEST ? `Latest ${LATEST} of ${total} notifications` : `${total} notification${total === 1 ? '' : 's'}`}</span>
      <button type="button" className="ws-text-btn" onClick={viewAll} aria-label="View all notifications">View all <ArrowRight size={16} /></button>
    </>
  );

  return (
    <div ref={wrap} className="ntf-bell" onKeyDown={(e) => { if (e.key === 'Escape' && open && !phone) { setOpen(false); bell.current?.focus(); } }}>
      <button
        ref={bell} type="button" className={`ws-icon-btn${unreadCount > 0 ? ' has-unread' : ''}`}
        onClick={() => setOpen(!open)} aria-haspopup="dialog" aria-expanded={open}
        aria-label={unreadCount > 0 ? `Notifications, ${unreadCount} unread` : 'Notifications'}
      >
        <Bell size={20} />
        {unreadCount > 0 && <span className="ntf-bell-count" aria-hidden="true">{unreadCount > 9 ? '9+' : unreadCount}</span>}
      </button>

      {phone ? (
        <Sheet open={open} onClose={() => setOpen(false)} title="Notifications" footer={foot} className="ntf-sheet">
          {(badge || markAll) && <div className="ntf-sheet-tools">{badge}{markAll}</div>}
          {body}
        </Sheet>
      ) : open && (
        <div className="ws-pop ntf-panel" role="dialog" aria-label="Notifications">
          <div className="ntf-panel-head">
            <strong>Notifications</strong>{badge}
            <span className="ntf-panel-tools">
              {markAll}
              <button type="button" className="ws-icon-btn" onClick={() => { setOpen(false); bell.current?.focus(); }} aria-label="Close notifications"><X size={18} /></button>
            </span>
          </div>
          <div className="ntf-panel-list">{body}</div>
          <div className="ntf-panel-foot">{foot}</div>
        </div>
      )}
    </div>
  );
}
