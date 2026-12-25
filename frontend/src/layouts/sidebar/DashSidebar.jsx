import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { useNotifications } from '@/context/NotificationContext';
import useUnreadMessages from '@/features/messages/useUnreadMessages';
import useSignOut from '@/hooks/useSignOut';
import useCardSpotlight from '@/hooks/useCardSpotlight';
import { DEV_LINKS, groupNavItems, visibleNavItems } from './sidebarLinks';

const OPEN_KEY = 'dashSidebarModules';
const readOpen = () => {
  try { return JSON.parse(localStorage.getItem(OPEN_KEY)) || {}; } catch { return {}; }
};
const badge = (n) => <span className="dash-nav-count">{n > 99 ? '99+' : n}</span>;
const chevron = <svg className="dash-chevron" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><polyline points="6 9 12 15 18 9"/></svg>;

/** Left menu shared by every workspace page. `active` is the key of the current page in sidebarLinks.jsx. */
export default function DashSidebar({ active }) {
  useCardSpotlight();
  const { user } = useAuth();
  const signOut = useSignOut();
  const navigate = useNavigate();
  const { unreadCount } = useNotifications();
  const unreadMessages = useUnreadMessages(user?.role === 'super_admin');
  const counts = { messages: unreadMessages, notifications: unreadCount };
  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem('dashSidebarCollapsed') === '1');
  useEffect(() => {
    document.documentElement.toggleAttribute('data-dash-collapsed', collapsed);
    localStorage.setItem('dashSidebarCollapsed', collapsed ? '1' : '0');
    return () => document.documentElement.removeAttribute('data-dash-collapsed');
  }, [collapsed]);
  const { single, modules } = groupNavItems(visibleNavItems(user));
  // Modules start closed and remember what was opened. The one holding the current page is opened on arrival.
  const [open, setOpen] = useState(() => {
    const current = modules.find((m) => m.items.some((i) => i.key === active));
    return current ? { ...readOpen(), [current.key]: true } : readOpen();
  });
  // Only clicks are remembered, not the automatic opening above
  const toggle = (k, isOpen) => {
    setOpen((o) => ({ ...o, [k]: !isOpen }));
    localStorage.setItem(OPEN_KEY, JSON.stringify({ ...readOpen(), [k]: !isOpen }));
  };

  const handleLogout = () => { setMobileOpen(false); signOut(); };

  const handleNav = (to) => {
    setMobileOpen(false);
    navigate(to);
  };

  const navItem = (item) => (
    <button
      key={item.key}
      title={item.label}
      className={`dash-nav-item ${active === item.key ? 'active' : ''}`}
      aria-current={active === item.key ? 'page' : undefined}
      onClick={() => handleNav(item.to)}
    >
      <span className="dash-nav-icon">{item.icon}</span>
      <span className="dash-nav-text">{item.label}</span>
      {counts[item.key] > 0 ? badge(counts[item.key]) : active === item.key && <span className="dash-nav-pip" />}
    </button>
  );

  return (
    <>
      {/* Menu button on tablets (phones have the bottom bar, layouts/tabbar) */}
      <div className="dash-mobile-toggle">
        <button
          className="dash-mobile-toggle-btn"
          onClick={() => setMobileOpen(true)}
          aria-label="Open Workspace Menu"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            <line x1="3" y1="12" x2="21" y2="12" />
            <line x1="3" y1="6" x2="21" y2="6" />
            <line x1="3" y1="18" x2="21" y2="18" />
          </svg>
        </button>
      </div>

      {/* Backdrop overlay for mobile drawer */}
      {mobileOpen && (
        <div
          className="dash-sidebar-backdrop"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* The Sidebar Container */}
      <div className={`dash-sidebar ${mobileOpen ? 'mobile-open' : ''}`}>
        <button type="button" className="dash-collapse-btn" onClick={() => setCollapsed((c) => !c)}
              title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'} aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'} aria-expanded={!collapsed}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                {collapsed ? <><polyline points="13 17 18 12 13 7"/><polyline points="6 17 11 12 6 7"/></> : <><polyline points="11 17 6 12 11 7"/><polyline points="18 17 13 12 18 7"/></>}
              </svg>
            </button>
        {/* Mobile drawer header with close button */}
        <div className="dash-sidebar-mobile-header">
          <span style={{ fontSize: '.88rem', fontWeight: 800, color: 'var(--text)' }}>
            Workspace Menu
          </span>
          <button
            onClick={() => setMobileOpen(false)}
            aria-label="Close menu"
            style={{
              background: 'none',
              border: 'none',
              color: 'var(--text-muted)',
              cursor: 'pointer',
              padding: '.25rem',
            }}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>

        {/* Same height as the top bar, so their lower lines meet */}
        <div className="dash-profile">
          <div className="sb-mark">SB</div>
          <div className="dash-profile-info">
            <div className="dash-profile-name">ShivaKumar<span className="p-brand-accent">_B</span></div>
            <div className="dash-profile-role">Developer Workspace</div>
          </div>
        </div>

        {/* Nav */}
        <nav className="dash-nav">
          {single.map(navItem)}

          {modules.map((m) => {
            const isOpen = Boolean(open[m.key]);
            const waiting = m.items.reduce((n, i) => n + (counts[i.key] || 0), 0);
            const here = m.items.some((i) => i.key === active);
            return (
              <div key={m.key} className="dash-module">
                <button type="button" className={`dash-nav-item dash-module-head${isOpen ? '' : ' shut'}${here ? ' here' : ''}`} onClick={() => toggle(m.key, isOpen)} aria-expanded={isOpen}>
                  <span className="dash-nav-icon">{m.icon}</span>
                  <span className="dash-nav-text">{m.label}</span>
                  {!isOpen && waiting > 0 && badge(waiting)}
                  {chevron}
                </button>
                <div className={`dash-group${isOpen ? '' : ' shut'}`}><div className="dash-group-inner dash-sub">
                  {m.items.map(navItem)}
                </div></div>
              </div>
            );
          })}

          <button type="button" className={`dash-nav-label dash-group-head${open.links === false ? ' shut' : ''}`} onClick={() => toggle('links', open.links !== false)} aria-expanded={open.links !== false}>
            <span>Quick Links</span><svg className="dash-chevron" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><polyline points="6 9 12 15 18 9"/></svg>
          </button>
          <div className={`dash-group${open.links === false ? ' shut' : ''}`}><div className="dash-group-inner">
          {DEV_LINKS.map((r) => (
            <a
              key={r.label}
              href={r.url}
              target="_blank"
              rel="noreferrer"
              className="dash-nav-item"
              style={{ textDecoration: 'none' }}
              onClick={() => setMobileOpen(false)}
            >
              <span className="dash-nav-icon">{r.icon}</span>
              <span className="dash-nav-text">{r.label}</span>
              <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" style={{ marginLeft: 'auto', opacity: .4 }}>
                <path d="M18 13v6a2 2 0 01-2 2H5a2 2 0 01-2-2V8a2 2 0 012-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/>
              </svg>
            </a>
          ))}
          </div></div>
        </nav>

        {/* Sign out returns to the portfolio; the theme switch is in the account menu of the top bar */}
        <div className="dash-sidebar-footer dash-foot-row">
          <button className="dash-foot-btn dash-foot-out" onClick={handleLogout} aria-label="Sign out">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/>
            </svg>
            <span>Sign Out</span>
          </button>
        </div>
      </div>
    </>
  );
}
