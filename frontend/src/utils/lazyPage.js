import { lazy } from 'react';

/** After a deployment the old page can ask for a JS/CSS file that no longer exists. */
export const isChunkError = (err) =>
  err?.name === 'ChunkLoadError' ||
  /dynamically imported module|importing a module script failed|unable to preload css|loading (css )?chunk|is not a valid javascript mime type/i.test(err?.message || '');

const KEY = 'pf_chunk_reload';
const WINDOW_MS = 5 * 60 * 1000;

/** Reload once to pick up the new version; never loops. */
function reloadOnce() {
  if (navigator.onLine === false) return false;
  try {
    if (Date.now() - Number(sessionStorage.getItem(KEY) || 0) < WINDOW_MS) return false;
    sessionStorage.setItem(KEY, String(Date.now()));
  } catch {
    return false; // can't remember the reload, so don't risk a loop
  }
  window.location.reload();
  return true;
}

/** React.lazy for whole pages: a missing file reloads the page once, then shows the error screen. */
export const lazyPage = (load) => lazy(() => load().catch((err) => {
  if (isChunkError(err) && reloadOnce()) return new Promise(() => {}); // keep the spinner until the reload
  throw err;
}));
