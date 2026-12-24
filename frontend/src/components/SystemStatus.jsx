import { useLocation } from 'react-router-dom';
import { checkNow, useApiStatus } from '../services/apiStatus';
import { dismissToast, useToasts } from '../utils/toast';

/** Global connection notice and short error messages. */
export default function SystemStatus() {
  const { status, checking, restored } = useApiStatus();
  const toasts = useToasts();
  const { pathname } = useLocation();
  // Visitors still get the whole portfolio when the server is down, so only tell them when they are offline.
  const isPublic = pathname === '/' || pathname === '/advanced';
  const showDown = status === 'offline' || (status === 'down' && !isPublic);
  const showBack = restored && !isPublic;

  return (
    <>
      <div className="sys-status" role="status" aria-live="polite">
        {showDown && (
          <div className="sys-pill is-down">
            <span className="sys-dot" aria-hidden="true" />
            <span className="sys-text">
              {status === 'offline'
                ? "You're offline. Some things won't work until you reconnect."
                : "Can't reach the server. It may be starting up; reconnecting…"}
            </span>
            <button type="button" onClick={checkNow} disabled={checking}>{checking ? 'Checking…' : 'Retry now'}</button>
          </div>
        )}
        {!showDown && showBack && (
          <div className="sys-pill is-up"><span className="sys-dot" aria-hidden="true" /><span className="sys-text">Back online</span></div>
        )}
      </div>
      <div className="sys-toasts" role="alert">
        {toasts.map((t) => (
          <div key={t.id} className={`sys-toast is-${t.type}`}>
            <span>{t.message}</span>
            <button type="button" aria-label="Dismiss" onClick={() => dismissToast(t.id)}>✕</button>
          </div>
        ))}
      </div>
    </>
  );
}
