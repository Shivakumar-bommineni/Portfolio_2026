import React from 'react';
import { isChunkError } from '../utils/chunkError';

const CSS = `
.err-screen{min-height:100vh;min-height:100dvh;display:grid;place-items:center;padding:24px;background:var(--bg,#0a0f1e);color:var(--text,#f1f5f9);font-family:'Inter',system-ui,sans-serif}
.err-card{width:100%;max-width:480px;padding:clamp(24px,6vw,40px);text-align:center;background:var(--surface,#111827);border:1px solid var(--border,#1f2937);border-radius:20px;box-shadow:0 24px 60px rgba(2,6,23,.25)}
.err-icon{width:60px;height:60px;margin:0 auto 20px;display:grid;place-items:center;border-radius:18px;color:#fff;background:linear-gradient(135deg,#2563eb,#7c3aed)}
.err-card h1{margin:0 0 10px;font-size:1.35rem;font-weight:800;letter-spacing:-.02em;color:inherit}
.err-card p{margin:0 0 24px;font-size:.95rem;line-height:1.6;color:var(--text-sec,#cbd5e1)}
.err-actions{display:flex;flex-wrap:wrap;gap:10px;justify-content:center}
.err-actions button{flex:1 1 150px;min-height:44px;padding:10px 18px;border-radius:12px;font:inherit;font-size:.9rem;font-weight:700;cursor:pointer;color:var(--text,#f1f5f9);background:transparent;border:1px solid var(--border,#334155)}
.err-actions .is-main{color:#fff;border-color:transparent;background:linear-gradient(135deg,#2563eb,#7c3aed)}
.err-actions button:focus-visible{outline:3px solid #60a5fa;outline-offset:2px}
.err-dev{margin-top:20px;text-align:left;font-size:.75rem;color:var(--text-muted,#94a3b8)}
.err-dev pre{max-height:220px;overflow:auto;white-space:pre-wrap;word-break:break-word}
.err-section{max-width:640px;margin:32px auto;padding:20px 24px;text-align:center;font-size:.9rem;color:var(--text-sec,#cbd5e1);border:1px dashed var(--border,#334155);border-radius:14px}
`;

// Things saved in the browser that could make the portfolio fail again on every visit.
const forgetSavedView = () => {
  try {
    localStorage.removeItem('portfolio_mode');
    localStorage.removeItem('pf_public_config');
  } catch { /* storage blocked */ }
};

/**
 * Catches a crash while drawing the page, so one broken part never leaves a blank site.
 *   level="page" (default)  full friendly screen
 *   level="section"         a small note in place of the section
 *   fallback                own replacement; use {null} for decoration that can simply disappear
 *   resetKey                when it changes (e.g. the route) the boundary tries again
 * Works outside the router and theme, so it uses no hooks and has colour fallbacks.
 */
export default class ErrorBoundary extends React.Component {
  state = { error: null, stack: '' };

  static getDerivedStateFromError(error) {
    return { error: error || new Error('Unknown error') };
  }

  componentDidCatch(error, info) {
    console.error('Something failed while drawing the page:', error, info?.componentStack);
    this.setState({ stack: info?.componentStack || '' });
    this.props.onError?.(error);
  }

  componentDidUpdate(prev) {
    if (this.state.error && prev.resetKey !== this.props.resetKey) this.reset();
  }

  reset = () => this.setState({ error: null, stack: '' });

  goHome = () => {
    forgetSavedView();
    window.location.assign('/');
  };

  render() {
    const { error, stack } = this.state;
    const { children, fallback, level = 'page' } = this.props;
    if (!error) return children;
    if (fallback !== undefined) return typeof fallback === 'function' ? fallback(this.reset) : fallback;
    if (level === 'section') {
      return (
        <>
          <style>{CSS}</style>
          <div className="err-section" role="alert">This section couldn't be shown. Reload the page to try again.</div>
        </>
      );
    }

    const updated = isChunkError(error);
    return (
      <div className="err-screen" role="alert">
        <style>{CSS}</style>
        <div className="err-card">
          <div className="err-icon" aria-hidden="true">
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              {updated
                ? <path d="M21 12a9 9 0 1 1-2.6-6.4M21 3v6h-6" />
                : <path d="M12 8v5M12 17h.01M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z" />}
            </svg>
          </div>
          <h1>{updated ? "This page couldn't finish loading" : 'Something went wrong on this page'}</h1>
          <p>
            {updated
              ? 'The site was probably just updated, or your connection dropped. Reload to get the latest version.'
              : 'The rest of the site still works. Try again, or go back to the home page.'}
          </p>
          <div className="err-actions">
            {updated
              ? <button type="button" className="is-main" onClick={() => window.location.reload()}>Reload page</button>
              : <button type="button" className="is-main" onClick={this.reset}>Try again</button>}
            {!updated && <button type="button" onClick={() => window.location.reload()}>Reload page</button>}
            <button type="button" onClick={this.goHome}>Go to home page</button>
          </div>
          {import.meta.env.DEV && (
            <details className="err-dev">
              <summary>Details (development only)</summary>
              <pre>{String(error)}{stack}</pre>
            </details>
          )}
        </div>
      </div>
    );
  }
}
