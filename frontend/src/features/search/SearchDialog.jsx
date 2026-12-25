import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import { Search } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import useDialog from '@/hooks/useDialog';
import { visibleNavItems } from '@/layouts/sidebar/sidebarLinks';
import { findItems, forgetItems, keptItems, loadItems } from './utils/searchIndex';
import './SearchDialog.css';

/** Opened by the search button of the top bar (openSearch.js) and by Ctrl+K, on workspace pages only. */
export default function SearchDialog() {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  useEffect(() => forgetItems, []); // signed out

  useEffect(() => {
    // Not on public pages, in a locked tab, or over a form with something typed in it
    const allowed = () => document.querySelector('.dash-topbar') && !document.querySelector('.modal-overlay, dialog[open]') && !document.documentElement.hasAttribute('data-dialog-open');
    const show = () => { if (allowed()) setOpen(true); };
    const onKey = (e) => {
      if (!(e.ctrlKey || e.metaKey) || e.shiftKey || e.altKey || e.key.toLowerCase() !== 'k' || !document.querySelector('.dash-topbar')) return;
      e.preventDefault(); // the browser's own search
      show();
    };
    window.addEventListener('app:search', show);
    window.addEventListener('keydown', onKey);
    return () => { window.removeEventListener('app:search', show); window.removeEventListener('keydown', onKey); };
  }, []);

  return open ? <Box user={user} onClose={() => setOpen(false)} /> : null;
}

function Box({ user, onClose }) {
  const navigate = useNavigate();
  const box = useRef(null);
  const input = useRef(null);
  const id = user.id || user.userId || user.email;
  const [items, setItems] = useState(() => keptItems(id));
  const [state, setState] = useState({ loading: true, failed: [] });
  const [query, setQuery] = useState('');
  const [at, setAt] = useState(0);
  useDialog(true, box, onClose);
  useEffect(() => { input.current.focus(); }, []);
  useEffect(() => {
    let gone = false;
    loadItems(id).then((r) => { if (!gone) { setItems(r.items); setState({ loading: false, failed: r.failed }); } });
    return () => { gone = true; };
  }, [id]);

  const pages = useMemo(() => visibleNavItems(user).map((p) => ({ id: p.key, type: 'Page', title: p.label, to: p.to, icon: p.icon })), [user]);
  const found = useMemo(() => (query.trim() ? findItems([...pages, ...items], query) : pages), [query, pages, items]);
  const current = Math.min(at, found.length - 1);

  const go = (item) => { onClose(); navigate(item.to); };
  const onKey = (e) => {
    if (e.key === 'Enter' && found[current]) { e.preventDefault(); go(found[current]); }
    const step = { ArrowDown: 1, ArrowUp: -1 }[e.key];
    if (!step || !found.length) return;
    e.preventDefault();
    const next = (current + step + found.length) % found.length;
    setAt(next);
    document.getElementById(`srch-${next}`)?.scrollIntoView({ block: 'nearest' });
  };

  return createPortal(
    <div className="ws-portal srch-back" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div ref={box} className="srch" role="dialog" aria-modal="true" aria-label="Search everything" tabIndex={-1}>
        <div className="srch-top">
          <Search size={19} aria-hidden="true" />
          <input ref={input} value={query} onChange={(e) => { setQuery(e.target.value); setAt(0); }} onKeyDown={onKey} placeholder="Search notes, tasks, jobs, questions…"
            role="combobox" aria-expanded="true" aria-controls="srch-list" aria-activedescendant={found.length ? `srch-${current}` : undefined} aria-label="Search everything" autoComplete="off" spellCheck={false} />
          <button type="button" onClick={onClose}>Close</button>
        </div>
        <ul id="srch-list" role="listbox" aria-label="Results">
          {found.map((item, i) => (
            <li key={item.id} id={`srch-${i}`} role="option" aria-selected={i === current} onClick={() => go(item)} onMouseMove={() => { if (i !== current) setAt(i); }}>
              {item.icon && <span className="srch-icon" aria-hidden="true">{item.icon}</span>}
              <span className="ws-cut">{item.title}</span><small>{item.type}</small>
            </li>
          ))}
        </ul>
        <p role="status">
          {state.loading ? (query && !found.length ? 'Searching…' : 'Loading your items…') : query.trim() && !found.length ? `Nothing found for “${query.trim()}”.` : state.failed.length ? `Not searched, could not be loaded: ${state.failed.join(', ')}.` : query.trim() ? `${found.length}${found.length === 30 ? ' best' : ''} result${found.length === 1 ? '' : 's'}` : 'Type to search, or open a page.'}
        </p>
      </div>
    </div>,
    document.body,
  );
}
