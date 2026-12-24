import { isUnreachable } from '../services/apiStatus';

const isTimeout = (err) => err?.code === 'ECONNABORTED' || err?.code === 'ETIMEDOUT';

/** Text for a failed request that a person can act on. */
export function errorText(err, fallback = 'Something went wrong. Please try again.') {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return 'You are offline. Check your internet connection and try again.';
  if (isUnreachable(err)) return "Can't reach the server right now. It may be starting up, so please try again in a minute.";
  if (err?.response?.status === 429) return err.response.data?.message || 'Too many requests. Please wait a moment and try again.';
  return err?.response?.data?.message || fallback;
}

/** Same for a save or delete: after a timeout nobody knows whether it went through. */
export function saveErrorText(err, what = 'save') {
  if (isTimeout(err)) return 'The server took too long to answer, so the change may or may not have gone through. Reload to check before trying again.';
  if (isUnreachable(err)) return `Couldn't ${what}: the server can't be reached. Nothing was changed on screen, so you can try again.`;
  return errorText(err, `Couldn't ${what}. Please try again.`);
}

/** Deleting something that no longer exists is a success. */
export const isGone = (err) => err?.response?.status === 404 && typeof err.response.data === 'object';
