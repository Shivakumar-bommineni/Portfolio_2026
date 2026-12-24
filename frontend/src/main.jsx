import React from 'react';
import ReactDOM from 'react-dom/client';
import App from '@/app/App';
import { ThemeProvider } from '@/context/ThemeContext';
import ErrorBoundary from '@/components/feedback/ErrorBoundary';
// Order matters: later files adjust earlier ones.
import './styles/base.css';
import './styles/dashboard.css';
import './styles/refinements.css';
import './styles/error-states.css';
import './styles/workspace.css';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <ErrorBoundary>
      <ThemeProvider>
        <App />
      </ThemeProvider>
    </ErrorBoundary>
  </React.StrictMode>
);

// The offline cache is for the deployed site only: on the dev server it would keep serving old code.
if (import.meta.env.DEV && 'serviceWorker' in navigator) {
  navigator.serviceWorker.getRegistrations().then((regs) => regs
    .filter((r) => (r.active || r.waiting || r.installing)?.scriptURL.endsWith('/sw.js'))
    .forEach((r) => r.unregister())).catch(() => {});
  window.caches?.keys().then((keys) => keys.filter((k) => k.startsWith('shiv-pwa')).forEach((k) => caches.delete(k))).catch(() => {});
}

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {});
  });
}
