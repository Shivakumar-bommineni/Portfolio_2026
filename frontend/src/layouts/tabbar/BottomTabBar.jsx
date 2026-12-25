import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { ExternalLink, Home, LogOut, MoreHorizontal, Moon, Sun } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/context/ThemeContext';
import { useNotifications } from '@/context/NotificationContext';
import useMediaQuery, { PHONE } from '@/hooks/useMediaQuery';
import useUnreadMessages from '@/features/messages/useUnreadMessages';
import useSignOut from '@/hooks/useSignOut';
import Sheet from '@/components/ui/Sheet';
import { DEV_LINKS, groupNavItems, visibleNavItems } from '../sidebar/sidebarLinks';

const TAB_COUNT = 4; // plus "More"
const TYPING = 'input:not([type="checkbox"]):not([type="radio"]):not([type="color"]), textarea, select';

/** Phones: the bar at the bottom of every workspace page. The tabs are the items with `tab` in sidebarLinks.jsx; the rest is under "More". */
export default function BottomTabBar() {
  const phone = useMediaQuery(PHONE);
  const { user } = useAuth();
  const { pathname } = useLocation();
  const items = visibleNavItems(user);
  if (!phone || !user || !items.some((i) => i.to === pathname)) return null;
  return <Bar items={items} pathname={pathname} user={user} />;
}

function Bar({ items, pathname, user }) {
  const leave = useSignOut();
  const { theme, toggle } = useTheme();
  const { unreadCount } = useNotifications();
  const unreadMessages = useUnreadMessages(user.role === 'super_admin');
  const navigate = useNavigate();
  const [more, setMore] = useState(false);

  const tabs = [...items.filter((i) => i.tab), ...items.filter((i) => !i.tab)].slice(0, TAB_COUNT);
  const rest = items.filter((i) => !tabs.includes(i));
  const { single, modules } = groupNavItems(rest);
  const groups = [...(single.length ? [{ key: 'single', items: single }] : []), ...modules];
  const at = tabs.findIndex((t) => t.to === pathname);
  const current = at === -1 ? TAB_COUNT : at;
  const counts = { messages: unreadMessages, notifications: unreadCount };

  // The bar steps aside while the on-screen keyboard is open
  useEffect(() => {
    const root = document.documentElement;
    const sync = () => root.toggleAttribute('data-typing', Boolean(document.activeElement?.matches(TYPING)));
    const later = () => setTimeout(sync, 50);
    document.addEventListener('focusin', sync);
    document.addEventListener('focusout', later);
    return () => {
      document.removeEventListener('focusin', sync);
      document.removeEventListener('focusout', later);
      root.removeAttribute('data-typing');
    };
  }, []);

  const go = (to) => { setMore(false); if (to !== pathname) navigate(to); else window.scrollTo({ top: 0, behavior: 'smooth' }); };
  const signOut = () => { setMore(false); leave(); };

  return (
    <>
      <nav className="ws-tabbar" aria-label="Main">
        <span className="ws-tabbar-slot" style={{ transform: `translateX(${current * 100}%)` }} aria-hidden="true"><i /></span>
        {tabs.map((t, i) => (
          <button key={t.key} type="button" onClick={() => go(t.to)} aria-current={i === current ? 'page' : undefined}
            aria-label={counts[t.key] ? `${t.label}, ${counts[t.key]} unread` : t.label}>
            <span className="ws-tab-icon">{t.icon}{counts[t.key] > 0 && <em>{counts[t.key] > 9 ? '9+' : counts[t.key]}</em>}</span>
            <span>{t.short || t.label}</span>
          </button>
        ))}
        <button type="button" className={current === TAB_COUNT ? 'is-active' : ''} onClick={() => setMore(true)} aria-haspopup="dialog" aria-expanded={more}
          aria-label={current === TAB_COUNT ? 'More pages, the current page is in here' : 'More pages'}>
          <span className="ws-tab-icon"><MoreHorizontal size={22} />{rest.some((r) => counts[r.key] > 0) && <em className="is-dot" />}</span>
          <span>More</span>
        </button>
      </nav>

      <Sheet open={more} onClose={() => setMore(false)} title="More">
        {groups.map((g) => (
          <div key={g.key}>
            {g.label && <h3 className="ws-group-head">{g.label}</h3>}
            <div className="ws-more-grid">
              {g.items.map((r) => (
                <button key={r.key} type="button" onClick={() => go(r.to)} aria-current={r.to === pathname ? 'page' : undefined}>
                  <span className="ws-more-icon">{r.icon}{counts[r.key] > 0 && <em>{counts[r.key] > 9 ? '9+' : counts[r.key]}</em>}</span>
                  <span>{r.label}</span>
                </button>
              ))}
            </div>
          </div>
        ))}
        <h3 className="ws-group-head">Quick links</h3>
        <div className="ws-more-links">
          {DEV_LINKS.map((l) => (
            <a key={l.label} href={l.url} target="_blank" rel="noreferrer">{l.icon} {l.label} <ExternalLink size={12} /></a>
          ))}
        </div>
        <div className="ws-menu">
          <button type="button" onClick={toggle}>{theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />} {theme === 'dark' ? 'Light mode' : 'Dark mode'}</button>
          <button type="button" onClick={() => go('/')}><Home size={18} /> View portfolio</button>
          <button type="button" className="is-danger" onClick={signOut}><LogOut size={18} /> Sign out</button>
        </div>
      </Sheet>
    </>
  );
}
