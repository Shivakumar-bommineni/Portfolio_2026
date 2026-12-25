import { createPortal } from 'react-dom';
import { Moon, Plus, Search, Sun } from 'lucide-react';
import { useTheme } from '@/context/ThemeContext';
import NotificationBell from '@/features/notifications/components/NotificationBell';
import { openSearch } from '@/features/search/openSearch';
import ProfileMenu from './ProfileMenu';

/**
 * The top bar of every workspace page: title, the page's own buttons, bell, theme, account.
 *   add={{ label: 'New note', onClick }}  the page's main "add" button (a round + button on phones)
 *   children                              other buttons of the page
 *   wide                                  many buttons: they get their own line on small screens
 */
export default function DashTopbar({ title, subtitle, add, wide = false, children }) {
  const { theme, toggle } = useTheme();
  return (
    <>
      <header className={`dash-topbar${wide ? ' is-wide' : ''}`}>
        <div className="ws-head">
          <h1 className="dash-topbar-title">{title}</h1>
          {subtitle && <div className="ws-sub">{subtitle}</div>}
        </div>
        {(children || add) && (
          <div className="ws-actions">
            {children}
            {add && <button type="button" className="btn btn-primary btn-sm ws-add" onClick={add.onClick}><Plus size={15} strokeWidth={2.6} /> {add.label}</button>}
          </div>
        )}
        <div className="ws-tools">
          <button type="button" className="ws-icon-btn" onClick={openSearch} aria-label="Search everything" title="Search everything (Ctrl+K)"><Search size={19} /></button>
          <NotificationBell />
          <button type="button" className="ws-icon-btn ws-theme" onClick={toggle} aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}>
            {theme === 'dark' ? <Sun size={19} /> : <Moon size={19} />}
          </button>
          <ProfileMenu />
        </div>
      </header>
      {add && createPortal(
        <button type="button" className="ws-fab" onClick={add.onClick} aria-label={add.label}><Plus size={24} strokeWidth={2.4} /></button>,
        document.body,
      )}
    </>
  );
}
