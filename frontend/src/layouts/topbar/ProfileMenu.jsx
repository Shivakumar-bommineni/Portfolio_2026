import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import { ChevronDown, ExternalLink, KeyRound, LogOut, Moon, MonitorSmartphone, PenSquare, ShieldCheck, Sun } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/context/ThemeContext';
import useMediaQuery, { PHONE } from '@/hooks/useMediaQuery';
import useSignOut from '@/hooks/useSignOut';
import Sheet from '@/components/ui/Sheet';
import ActiveDevicesModal from '@/features/auth/components/ActiveDevicesModal';
import ChangePasswordModal from '@/features/auth/components/ChangePasswordModal';
import { shownUser } from './shownUser';

/** The account button in the top bar: a dropdown on computers and tablets, a bottom sheet on phones. */
export default function ProfileMenu() {
  const { user } = useAuth();
  const signOut = useSignOut();
  const { theme, toggle } = useTheme();
  const phone = useMediaQuery(PHONE);
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [dialog, setDialog] = useState(null); // 'devices' | 'password'
  const wrap = useRef(null);
  const { firstName, fullName, initials } = shownUser(user);

  useEffect(() => {
    if (!open || phone) return undefined;
    const away = (e) => { if (!wrap.current?.contains(e.target)) setOpen(false); };
    const esc = (e) => { if (e.key === 'Escape') { setOpen(false); wrap.current?.querySelector('button')?.focus(); } };
    document.addEventListener('pointerdown', away);
    document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('pointerdown', away); document.removeEventListener('keydown', esc); };
  }, [open, phone]);

  const pick = (action) => () => { setOpen(false); action(); };

  const menu = (
    <>
      <div className="ws-user">
        <span className="ws-avatar is-lg" aria-hidden="true">{initials}</span>
        <span><b>{fullName}</b>{user?.email && <small>{user.email}</small>}</span>
      </div>
      <div className="ws-user-status"><span className="pulse-dot" style={{ background: '#10b981' }} /> Protected · 1 device at a time</div>
      <div className="ws-menu">
        <button type="button" onClick={pick(() => setDialog('devices'))}><MonitorSmartphone size={18} /> Active devices</button>
        <button type="button" onClick={pick(() => setDialog('password'))}><KeyRound size={18} /> Change password</button>
        {user?.role === 'super_admin' && <button type="button" onClick={pick(() => navigate('/security'))}><ShieldCheck size={18} /> Security &amp; backup</button>}
        <button type="button" onClick={pick(() => navigate('/portfolio-editor'))}><PenSquare size={18} /> Edit portfolio</button>
        <a href="/" target="_blank" rel="noreferrer" onClick={() => setOpen(false)}><ExternalLink size={18} /> View public portfolio</a>
        <button type="button" onClick={toggle}>{theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />} {theme === 'dark' ? 'Light mode' : 'Dark mode'}</button>
        <button type="button" className="is-danger" onClick={pick(signOut)}><LogOut size={18} /> Sign out</button>
      </div>
    </>
  );

  return (
    <div ref={wrap} className="ws-profile">
      <button type="button" className="ws-profile-btn" onClick={() => setOpen(!open)} aria-haspopup="dialog" aria-expanded={open} aria-label="Account menu">
        <span className="ws-avatar" aria-hidden="true">{initials}</span>
        <span className="ws-profile-name">{firstName}</span>
        <ChevronDown size={14} className="ws-profile-caret" />
      </button>
      {phone
        ? <Sheet open={open} onClose={() => setOpen(false)} title="Account">{menu}</Sheet>
        : open && <div className="ws-pop ws-profile-pop" role="dialog" aria-label="Account">{menu}</div>}
      {dialog && createPortal(
        <div className="ws-portal">
          {dialog === 'devices' ? <ActiveDevicesModal onClose={() => setDialog(null)} /> : <ChangePasswordModal onClose={() => setDialog(null)} />}
        </div>,
        document.body,
      )}
    </div>
  );
}
