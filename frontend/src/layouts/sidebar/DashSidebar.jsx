import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/context/ThemeContext';
import useCardSpotlight from '@/hooks/useCardSpotlight';
import { SunIcon, MoonIcon } from '@/components/ui/ThemeIcons';
import { NAV_ITEMS, DEV_LINKS } from './sidebarLinks';

/** Left menu shared by every workspace page. `active` is the key of the current page in sidebarLinks.jsx. */
export default function DashSidebar({ active, onOpenDevices }) {
  useCardSpotlight();
  const { user, logout } = useAuth();
  const { theme, toggle } = useTheme();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem('dashSidebarCollapsed') === '1');
  useEffect(() => {
    document.documentElement.toggleAttribute('data-dash-collapsed', collapsed);
    localStorage.setItem('dashSidebarCollapsed', collapsed ? '1' : '0');
    return () => document.documentElement.removeAttribute('data-dash-collapsed');
  }, [collapsed]);
  const [shut, setShut] = useState({});
  const flip = (k) => setShut((o) => ({ ...o, [k]: !o[k] }));
  const initials = user?.fullName?.split(' ').map((n) => n[0]).join('').toUpperCase().slice(0, 2) || 'SB';

  const handleLogout = async () => {
    setMobileOpen(false);
    await logout();
    navigate('/', { replace: true });
  };

  const handleNav = (to) => {
    setMobileOpen(false);
    navigate(to);
  };

  return (
    <>
      {/* Mobile Floating Menu Button (visible only on <= 900px) */}
      <div style={{ position: 'fixed', top: '12px', left: '12px', zIndex: 85 }}>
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

        {/* Identity — single unified header */}
        <div className="dash-profile" style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', justifyContent: 'center', height: 'auto', padding: '1.25rem 1.5rem', gap: '.6rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '.75rem', width: '100%' }}>
            <div className="sb-mark" style={{ width: 36, height: 36, borderRadius: 10, fontSize: '.9rem', flexShrink: 0, background: 'var(--grad)', boxShadow: '0 4px 12px rgba(37,99,235,0.25)' }}>SB</div>
            <div className="dash-profile-info" style={{ flex: 1, minWidth: 0 }}>
              <div className="dash-profile-name" style={{ fontSize: '.95rem', fontWeight: 800 }}>
                ShivaKumar<span className="p-brand-accent">_B</span>
              </div>
              <div className="dash-profile-role" style={{ color: 'var(--text-muted)', fontSize: '.72rem', fontWeight: 600 }}>
                Developer Workspace
              </div>
            </div>
          </div>

          {/* MDM Protected Live Pill */}
          <div
            className="glass-pill glass-pill-success"
            style={{ fontSize: '.68rem', padding: '.2rem .6rem', cursor: onOpenDevices ? 'pointer' : 'default' }}
            onClick={() => {
              if (onOpenDevices) {
                setMobileOpen(false);
                onOpenDevices();
              }
            }}
            title="Click to view active devices & login locations"
          >
            <span className="pulse-dot" style={{ background: '#10b981' }} />
            <span>MDM Active · 1 Device</span>
          </div>
        </div>

        {/* Nav */}
        <nav className="dash-nav">
          <button type="button" className={`dash-nav-label dash-group-head${shut.main ? ' shut' : ''}`} onClick={() => flip('main')} aria-expanded={!shut.main}>
            <span>Main Menu</span><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><polyline points="6 9 12 15 18 9"/></svg>
          </button>
          <div className={`dash-group${shut.main ? ' shut' : ''}`}><div className="dash-group-inner">
          {NAV_ITEMS.filter((item) => !item.ownerOnly || user?.role === 'super_admin').map((item) => (
            <button
              key={item.key}
              title={item.label}
              className={`dash-nav-item ${active === item.key ? 'active' : ''}`}
              onClick={() => handleNav(item.to)}
            >
              <span className="dash-nav-icon">{item.icon}</span>
              <span className="dash-nav-text">{item.label}</span>
              {active === item.key && <span className="dash-nav-pip" />}
            </button>
          ))}
          </div></div>

          <button type="button" className={`dash-nav-label dash-group-head${shut.links ? ' shut' : ''}`} onClick={() => flip('links')} aria-expanded={!shut.links}>
            <span>Quick Links</span><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><polyline points="6 9 12 15 18 9"/></svg>
          </button>
          <div className={`dash-group${shut.links ? ' shut' : ''}`}><div className="dash-group-inner">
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

        {/* Footer pinned: compact action row */}
        <div className="dash-sidebar-footer dash-foot-row">
          <button className="dash-foot-btn" onClick={toggle} title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'} aria-label="Toggle theme">
            {theme === 'dark' ? <SunIcon /> : <MoonIcon />}
          </button>
          <Link to="/" className="dash-foot-btn" title="View portfolio" aria-label="View portfolio" onClick={() => setMobileOpen(false)}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/>
            </svg>
          </Link>
          <button className="dash-foot-btn dash-foot-out" onClick={handleLogout}>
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
