import { useEffect, useRef, useState } from 'react';

const LOCK = 'workspace-tab';

/**
 * Lets only one tab of this browser use the workspace. The browser itself gives the lock to one tab, and frees it when
 * that tab is closed or crashes. A blocked tab doesn't wait in line: it would get the lock whenever the active tab is reloaded.
 *   state     'checking', 'active' or 'blocked'
 *   takeOver  makes this the active tab; the other one becomes blocked
 */
export default function useSingleTab(enabled) {
  const [state, setState] = useState('checking');
  const takeOver = useRef(() => {});

  useEffect(() => {
    if (!enabled) return undefined;
    // Very old browsers don't have locks: better to work in several tabs than not at all
    if (!navigator.locks) { setState('active'); return () => setState('checking'); }
    let stopped = false;
    let release = () => {};

    const hold = () => new Promise((done) => {
      release = done;
      if (stopped) done(); else setState('active');
    });
    const blocked = () => { if (!stopped) setState('blocked'); };

    // Not given in time, or taken over by another tab later. The short wait is for a reload: the old page may still be letting go.
    const attempt = new AbortController();
    const timer = setTimeout(() => attempt.abort(), 400);
    navigator.locks.request(LOCK, { signal: attempt.signal }, hold).catch(blocked);
    takeOver.current = () => navigator.locks.request(LOCK, { steal: true }, hold).catch(blocked);

    return () => {
      stopped = true;
      clearTimeout(timer);
      attempt.abort();
      release();
      setState('checking');
    };
  }, [enabled]);

  return { state, takeOver: () => takeOver.current() };
}
