/**
 * Is the backend reachable? One small store shared by the whole app.
 *   ok       everything answers
 *   offline  the device has no internet
 *   down     the server is asleep, restarting or unreachable
 * While it is down we check again in the background; when it is back an `app:backend-up`
 * event is sent so pages that failed to load can load again by themselves.
 */
import { useSyncExternalStore } from 'react';

// Public endpoint that also reads the database, so "ok" means pages can really load.
const PROBE_URL = '/api/portfolio/public';
const DELAYS = [3000, 5000, 10000, 20000, 30000];
const STABLE_MS = 60000; // the wait only gets short again after a minute without failures

let state = { status: 'ok', checking: false, restored: false };
const listeners = new Set();
const set = (patch) => {
  state = { ...state, ...patch };
  listeners.forEach((l) => l());
};

let timer = 0;
let attempts = 0;
let upSince = 0;
let restoredTimer = 0;
let probing = null;

const isOffline = () => typeof navigator !== 'undefined' && navigator.onLine === false;

async function askServer() {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), 20000);
  try {
    const res = await fetch(PROBE_URL, { cache: 'no-store', signal: ctrl.signal });
    return res.ok && /json/i.test(res.headers.get('content-type') || '');
  } catch {
    return false;
  } finally {
    clearTimeout(t);
  }
}

function schedule() {
  clearTimeout(timer);
  timer = setTimeout(() => {
    if (document.hidden) schedule(); // nobody is looking: wait
    else checkNow();
  }, DELAYS[Math.min(attempts, DELAYS.length - 1)]);
  attempts += 1;
}

function markDown() {
  clearTimeout(restoredTimer);
  if (state.status === 'ok' && upSince && Date.now() - upSince > STABLE_MS) attempts = 0;
  const status = isOffline() ? 'offline' : 'down';
  if (state.status === 'ok') schedule();
  if (state.status !== status || state.restored) set({ status, restored: false });
}

function markUp() {
  if (state.status === 'ok') return;
  clearTimeout(timer);
  upSince = Date.now();
  set({ status: 'ok', restored: true });
  restoredTimer = setTimeout(() => set({ restored: false }), 3500);
  window.dispatchEvent(new Event('app:backend-up'));
}

/** Ask the server right now. Resolves to true when it answers. */
export function checkNow() {
  if (probing) return probing;
  clearTimeout(timer);
  set({ checking: true });
  probing = askServer().then((up) => {
    probing = null;
    set({ checking: false });
    if (up) markUp();
    else if (state.status === 'ok') markDown();
    else {
      markDown(); // keeps offline / down wording right
      schedule();
    }
    return up;
  });
  return probing;
}

/** An aborted request (page change, component gone) says nothing about the server. */
const isCancelled = (err) => err?.code === 'ERR_CANCELED' || err?.message === 'Request aborted';

/** True when the request never got a real answer from our API (as opposed to an API error message). */
export function isUnreachable(err) {
  if (!err || isCancelled(err)) return false;
  if (err.isHtml) return true;
  if (!err.response) return Boolean(err.config || err.request || err.name === 'TypeError');
  const { status, data } = err.response;
  if (status === 502 || status === 503 || status === 504) return true;
  // A gateway / proxy page instead of our JSON
  return status >= 500 && (data === null || typeof data !== 'object');
}

export function reportFailure(err) {
  if (isUnreachable(err)) markDown();
  else if (err?.response?.status >= 500 && state.status === 'ok' && !probing) {
    // One endpoint failing is not an outage; ask before telling anybody.
    askServer().then((up) => { if (!up) markDown(); });
  }
}

if (typeof window !== 'undefined') {
  window.addEventListener('offline', () => markDown());
  window.addEventListener('online', () => { if (state.status !== 'ok') checkNow(); });
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && state.status !== 'ok') checkNow();
  });
}

const subscribe = (l) => { listeners.add(l); return () => listeners.delete(l); };
export const getApiStatus = () => state;
export const useApiStatus = () => useSyncExternalStore(subscribe, getApiStatus);
