import { Fragment, useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { AppWindow } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import useSingleTab from '@/hooks/useSingleTab';
import { hasUnsaved } from '@/utils/unsaved';

// The portfolio may be open in any number of tabs; every other page needs a login and works in one tab
const PUBLIC = ['/', '/advanced', '/login', '/register', '/forgot-password'];

/** Shown over everything in a tab that may not be used. A modal dialog also blocks the keyboard for the page behind it. */
function BlockedTab({ onUse, onLeave }) {
  const box = useRef(null);
  useEffect(() => { if (!box.current.open) box.current.showModal(); }, []);
  return (
    <dialog ref={box} className="tab-lock" aria-labelledby="tab-lock-title"
      onCancel={(e) => e.preventDefault()} onClose={() => box.current?.showModal()}>
      <span className="ws-tile" style={{ '--tone': '#3b82f6' }} aria-hidden="true"><AppWindow size={24} /></span>
      <h1 id="tab-lock-title">Already open in another tab</h1>
      <p>Your dashboard works in one tab at a time. Go back to that tab, or use it here instead. The other tab will then be locked.</p>
      <div>
        <button type="button" className="btn btn-primary" onClick={onUse}>Use it here</button>
        <button type="button" className="btn btn-secondary" onClick={onLeave}>View portfolio</button>
      </div>
    </dialog>
  );
}

/** Opens the private pages in one tab of the browser only. */
export default function SingleTab({ children }) {
  const { user } = useAuth();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const locked = Boolean(user) && !PUBLIC.includes(pathname.replace(/(.)\/+$/, '$1'));
  const { state, takeOver } = useSingleTab(locked);
  const [visit, setVisit] = useState(0);
  const [opened, setOpened] = useState(false); // was the active tab before: its page stays, so nothing typed is lost
  const paused = useRef(false);

  // With unsaved text here, leaving would ask first, and that question would be hidden behind this screen
  const leave = () => { if (hasUnsaved()) window.open('/', '_blank', 'noopener'); else navigate('/'); };

  useEffect(() => {
    if (!locked) { setOpened(false); paused.current = false; return; }
    if (state === 'blocked') paused.current = true;
    if (state !== 'active') return;
    setOpened(true);
    // Back after a break: load the page again, because the other tab may have changed things
    if (paused.current && !hasUnsaved() && !document.querySelector('.modal-overlay')) setVisit((n) => n + 1);
    paused.current = false;
  }, [locked, state]);

  return (
    <>
      {!locked || state === 'active' || opened
        ? <Fragment key={visit}>{children}</Fragment>
        : <div className="full-loader"><div className="spinner" /></div>}
      {locked && state === 'blocked' && <BlockedTab onUse={takeOver} onLeave={leave} />}
    </>
  );
}
