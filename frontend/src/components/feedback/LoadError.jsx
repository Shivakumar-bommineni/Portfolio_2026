import { errorText, isGone } from '@/utils/apiError';
import { isUnreachable } from '@/services/apiStatus';
import ErrorFigure from './ErrorFigure';

/** Shown in place of a page's content when it could not be loaded. */
export default function LoadError({ error, onRetry, what = 'this page', compact = false }) {
  const missing = isGone(error); // usually this site is newer than the server
  const waiting = isUnreachable(error);
  return (
    <div className={`load-error${compact ? ' is-compact' : ''}`} role="alert">
      {compact ? (
        <span className="load-error-icon" aria-hidden="true">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M2 2l20 20M8.5 16.4a5 5 0 0 1 7 0M5 12.9a10 10 0 0 1 5.2-2.8M19 12.9a10 10 0 0 0-2-1.5M2 8.8a15 15 0 0 1 4.2-2.6M22 8.8a15 15 0 0 0-11.3-3.8M12 20h.01" />
          </svg>
        </span>
      ) : <ErrorFigure kind={waiting ? 'offline' : 'broken'} />}
      <div className="load-error-body">
        <div className="load-error-title">Couldn't load {what}</div>
        <div className="load-error-text">
          {missing ? 'The server does not know this yet. Deploy the latest backend, then try again.' : errorText(error, 'The server had a problem answering.')}
          {waiting && ' This page loads by itself as soon as the server is back.'}
        </div>
      </div>
      <button type="button" className="btn btn-primary btn-sm" onClick={onRetry}>Try again</button>
    </div>
  );
}
