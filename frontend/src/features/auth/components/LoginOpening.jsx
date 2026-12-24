import { useEffect, useState } from 'react';
import LoginBrand from './LoginBrand';
import './LoginOpening.css';

const EVENT = 'app:login-opening';
const TOTAL_MS = 2050;

/** Play the opening. Call it right after a successful login, with the login card if it is on screen. */
export function playLoginOpening(user, cardEl) {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const r = cardEl?.getBoundingClientRect();
  const full = user?.fullName || '';
  const name = !full || /super/i.test(full) ? 'Shivakumar' : full.split(' ')[0];
  // On wide screens the doors are the two login panels, so they part where the panels meet.
  const brand = document.querySelector('.lx-page .lb')?.getBoundingClientRect();
  const wide = window.matchMedia('(min-width: 1024px)').matches; // same breakpoint as LoginPage.css
  const split = brand && wide ? brand.width : null;
  const box = r && r.width ? { left: r.left, top: r.top, width: r.width, height: r.height } : null;
  window.dispatchEvent(new CustomEvent(EVENT, { detail: { name, split, box } }));
}

/**
 * Login → dashboard, about two seconds: the login card flips to "Welcome back" while it moves
 * onto the line between the two login panels, then the panels open like two doors. The dashboard loads behind it, so no time is lost.
 * A click or any key skips it. Styles: LoginOpening.css.
 */
export default function LoginOpening() {
  const [run, setRun] = useState(null);

  useEffect(() => {
    const start = (e) => setRun({ ...e.detail, id: Date.now() });
    window.addEventListener(EVENT, start);
    return () => window.removeEventListener(EVENT, start);
  }, []);

  useEffect(() => {
    if (!run) return undefined;
    const end = () => setRun(null);
    const t = setTimeout(end, TOTAL_MS);
    window.addEventListener('keydown', end);
    return () => { clearTimeout(t); window.removeEventListener('keydown', end); };
  }, [run]);

  if (!run) return null;
  const { split, box } = run;
  const vars = split ? {
    '--lo-split': `${split}px`,
    '--lo-dx': box ? `${split - box.left - box.width / 2}px` : '0px',
  } : undefined;
  return (
    <div className={`lo${split ? ' is-split' : ''}`} style={vars} key={run.id} onClick={() => setRun(null)} role="status">
      <div className="lo-door is-left" aria-hidden="true">{split && <LoginBrand still />}</div>
      <div className="lo-door is-right" aria-hidden="true" />
      <div className="lo-seam" aria-hidden="true" />
      <div className={`lo-stage${box ? '' : ' is-centered'}`} style={box || undefined}>
        <div className="lo-card">
          <div className="lo-face is-front" aria-hidden="true">
            <span className="lo-logo">SB</span>
            <span className="lo-sub">Owner Login</span>
          </div>
          <div className="lo-face is-back">
            <svg className="lo-check" viewBox="0 0 80 80" fill="none" aria-hidden="true">
              <circle cx="40" cy="40" r="35" pathLength="1" />
              <path d="M25 41.5 35.5 52 56 30.5" pathLength="1" />
            </svg>
            <span className="lo-title">Welcome back, {run.name}</span>
            <span className="lo-sub">Opening your dashboard</span>
            <span className="lo-bar" aria-hidden="true"><i /></span>
          </div>
        </div>
      </div>
    </div>
  );
}
