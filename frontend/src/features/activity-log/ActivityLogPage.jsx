import { useState } from 'react';
import DashSidebar from '@/layouts/sidebar/DashSidebar';
import api from '@/services/httpClient';
import useLoader from '@/hooks/useLoader';
import LoadError from '@/components/feedback/LoadError';

const ALERTS = ['LOGIN_FAILED', 'ACCOUNT_LOCKED', 'LOGIN_BLOCKED_OTHER_DEVICE', 'CHANGE_PASSWORD_FAILED'];

const label = (action) => {
  const text = action.replace(/_/g, ' ').toLowerCase();
  return text.charAt(0).toUpperCase() + text.slice(1);
};

/** "…Windows NT 10.0…Chrome/…" → "Chrome on Windows"; names the app already made are kept. */
const device = (text = '') => {
  if (!text.startsWith('Mozilla/')) return text || '—';
  const browser = /Edg\//.test(text) ? 'Edge' : /Chrome\//.test(text) ? 'Chrome' : /Firefox\//.test(text) ? 'Firefox' : /Safari\//.test(text) ? 'Safari' : 'Browser';
  const os = /Windows/.test(text) ? 'Windows' : /Android/.test(text) ? 'Android' : /iPhone|iPad/.test(text) ? 'iOS' : /Mac OS/.test(text) ? 'macOS' : /Linux/.test(text) ? 'Linux' : 'unknown system';
  return `${browser} on ${os}`;
};

const cell = { padding: '.7rem 1rem', textAlign: 'left', whiteSpace: 'nowrap' };

export default function ActivityLogPage() {
  const [page, setPage] = useState(1);
  const [logs, setLogs] = useState([]);
  const [totalPages, setTotalPages] = useState(1);
  const { loading, error, reload } = useLoader(
    () => api.get('/super-admin/audit-logs', { params: { page, limit: 25 } }),
    (res) => { setLogs(res.data.logs || []); setTotalPages(res.data.totalPages || 1); },
    [page],
  );

  return (
    <div className="dash-layout">
      <DashSidebar active="activity" />
      <div className="dash-main">
        <header className="dash-topbar">
          <div className="dash-topbar-title">Activity Log</div>
          <div className="dash-topbar-right">
            <button type="button" className="btn btn-secondary btn-sm" onClick={reload} disabled={loading}>Refresh</button>
          </div>
        </header>

        <div style={{ padding: '1.5rem' }}>
          <p style={{ color: 'var(--text-muted)', fontSize: '.85rem', marginTop: 0 }}>
            Sign-ins and changes on your account, kept for 90 days.
          </p>
          <div className="info-card" style={{ overflowX: 'auto' }}>
            {loading && logs.length === 0 ? (
              <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-muted)' }}>Loading…</div>
            ) : error ? (
              <LoadError error={error} onRetry={reload} what="the activity log" />
            ) : logs.length === 0 ? (
              <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-muted)' }}>No activity yet.</div>
            ) : (
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '.85rem' }}>
                <thead>
                  <tr style={{ borderBottom: '2px solid var(--border)', color: 'var(--text-muted)' }}>
                    {['When', 'Activity', 'Who', 'Device', 'IP address'].map((h) => <th key={h} style={cell}>{h}</th>)}
                  </tr>
                </thead>
                <tbody>
                  {logs.map((l) => (
                    <tr key={l.id} style={{ borderBottom: '1px solid var(--border)' }}>
                      <td style={cell}>{new Date(l.created_at).toLocaleString('en-IN')}</td>
                      <td style={{ ...cell, fontWeight: 700, color: ALERTS.includes(l.action) ? 'var(--error)' : 'var(--text)' }}>{label(l.action)}</td>
                      <td style={cell}>{l.actor_name || 'Unknown visitor'}</td>
                      <td style={cell}>{device(l.details?.device)}</td>
                      <td style={cell}>{l.ip_address || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>

          <div style={{ display: 'flex', gap: '.75rem', justifyContent: 'center', alignItems: 'center', marginTop: '1rem' }}>
            <button type="button" className="btn btn-secondary btn-sm" disabled={page <= 1 || loading} onClick={() => setPage(page - 1)}>Newer</button>
            <span style={{ fontSize: '.8rem', color: 'var(--text-muted)' }}>Page {page} of {totalPages}</span>
            <button type="button" className="btn btn-secondary btn-sm" disabled={page >= totalPages || loading} onClick={() => setPage(page + 1)}>Older</button>
          </div>
        </div>
      </div>
    </div>
  );
}
