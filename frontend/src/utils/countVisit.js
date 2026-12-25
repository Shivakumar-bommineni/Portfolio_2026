import { apiBaseUrl } from '@/services/httpClient';

const OWN = 'shiv_own_device';
const LOCAL = /^(localhost|127\.|192\.168\.|10\.|\[::1\])/;
const sent = new Set();

/** The owner signed in here, so visits from this browser are not counted any more. */
export const markOwnDevice = () => { try { localStorage.setItem(OWN, '1'); } catch { /* private mode */ } };

/**
 * Counts a visit ('view') or a download of the resume ('resume') of the public portfolio, once per page load.
 * The visitor never waits for it and never sees a failure. The server keeps daily totals only.
 * A link like /?from=linkedin tells where it was posted.
 */
export function countVisit(kind) {
  if (sent.has(kind) || LOCAL.test(window.location.hostname)) return;
  try { if (localStorage.getItem(OWN)) return; } catch { /* count it */ }
  sent.add(kind);
  const params = new URLSearchParams(window.location.search);
  const body = JSON.stringify({ kind, from: params.get('from') || params.get('utm_source') || '', referrer: document.referrer });
  fetch(`${apiBaseUrl}/site/visit`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body, keepalive: true, credentials: 'omit' }).catch(() => {});
}
