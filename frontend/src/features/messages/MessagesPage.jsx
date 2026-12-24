import { useEffect, useState } from 'react';
import DashSidebar from '@/layouts/sidebar/DashSidebar';
import api from '@/services/httpClient';
import useLoader from '@/hooks/useLoader';
import LoadError from '@/components/feedback/LoadError';
import { toast } from '@/utils/toast';
import { saveErrorText } from '@/utils/apiError';

const EMAIL_STATUS = {
  sent: { text: 'Emailed to you', color: 'var(--success)' },
  failed: { text: 'Email failed', color: 'var(--error)' },
  off: { text: 'Email not set up', color: 'var(--text-muted)' },
  pending: { text: 'Sending email…', color: 'var(--text-muted)' },
};
const REFRESH_MS = 30000;

export default function MessagesPage() {
  const [page, setPage] = useState(1);
  const [data, setData] = useState({ messages: [], unread: 0, totalPages: 1 });
  const [openId, setOpenId] = useState(null);
  const [busy, setBusy] = useState(null);
  const { loading, error, reload } = useLoader(
    () => api.get('/messages', { params: { page } }),
    (res) => setData(res.data),
    [page],
  );

  // New messages also raise a notification; this keeps the open list current
  useEffect(() => {
    const timer = setInterval(() => { if (!document.hidden) reload(); }, REFRESH_MS);
    return () => clearInterval(timer);
  }, [reload]);

  const patch = (id, changes, unread) => setData((d) => ({
    ...d,
    unread: unread ?? d.unread,
    messages: d.messages.map((m) => (m.id === id ? { ...m, ...changes } : m)),
  }));

  const open = async (m) => {
    setOpenId(openId === m.id ? null : m.id);
    if (m.is_read) return;
    try {
      await api.put(`/messages/${m.id}/read`);
      patch(m.id, { is_read: true }, Math.max(data.unread - 1, 0));
    } catch {
      // it stays unread and can be marked next time
    }
  };

  const resend = async (id) => {
    setBusy(id);
    try {
      const res = await api.post(`/messages/${id}/resend`, {}, { timeout: 45000 });
      patch(id, { email_status: res.data.emailStatus, email_error: res.data.emailError });
    } catch (err) {
      toast(saveErrorText(err, 'send the email'));
    } finally {
      setBusy(null);
    }
  };

  const remove = async (id) => {
    if (!window.confirm('Delete this message? This cannot be undone.')) return;
    try {
      await api.delete(`/messages/${id}`);
      reload();
    } catch (err) {
      toast(saveErrorText(err, 'delete the message'));
    }
  };

  return (
    <div className="dash-layout">
      <DashSidebar active="messages" />
      <div className="dash-main">
        <header className="dash-topbar">
          <div className="dash-topbar-title">Messages{data.unread > 0 ? ` (${data.unread} new)` : ''}</div>
          <div className="dash-topbar-right">
            <button type="button" className="btn btn-secondary btn-sm" onClick={reload} disabled={loading}>Refresh</button>
          </div>
        </header>

        <div style={{ padding: '1.5rem', display: 'grid', gap: '.75rem' }}>
          {loading && data.messages.length === 0 ? (
            <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-muted)' }}>Loading…</div>
          ) : error ? (
            <LoadError error={error} onRetry={reload} what="your messages" />
          ) : data.messages.length === 0 ? (
            <div className="info-card" style={{ textAlign: 'center', color: 'var(--text-muted)' }}>
              No messages yet. Messages from your portfolio's contact form appear here.
            </div>
          ) : data.messages.map((m) => {
            const status = EMAIL_STATUS[m.email_status] || EMAIL_STATUS.pending;
            const expanded = openId === m.id;
            return (
              <div key={m.id} className="info-card" style={{ borderLeft: `4px solid ${m.is_read ? 'var(--border)' : 'var(--primary)'}` }}>
                <button type="button" onClick={() => open(m)} aria-expanded={expanded}
                  style={{ all: 'unset', cursor: 'pointer', display: 'block', width: '100%' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: '1rem', flexWrap: 'wrap' }}>
                    <span style={{ fontWeight: m.is_read ? 600 : 800, color: 'var(--text)' }}>{m.name} · {m.email}</span>
                    <span style={{ fontSize: '.75rem', color: 'var(--text-muted)' }}>{new Date(m.created_at).toLocaleString('en-IN')}</span>
                  </div>
                  <div style={{ marginTop: '.4rem', fontSize: '.86rem', color: 'var(--text-muted)', overflowWrap: 'anywhere', whiteSpace: expanded ? 'pre-wrap' : 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {m.message}
                  </div>
                </button>

                {expanded && (
                  <div style={{ display: 'flex', gap: '.6rem', alignItems: 'center', flexWrap: 'wrap', marginTop: '.9rem' }}>
                    <a className="btn btn-primary btn-sm" href={`mailto:${encodeURIComponent(m.email)}?subject=${encodeURIComponent('Re: your message on my portfolio')}`}>Reply</a>
                    {m.email_status !== 'sent' && (
                      <button type="button" className="btn btn-secondary btn-sm" onClick={() => resend(m.id)} disabled={busy === m.id}>
                        {busy === m.id ? 'Sending…' : 'Email it to me'}
                      </button>
                    )}
                    <button type="button" className="btn btn-secondary btn-sm" onClick={() => remove(m.id)}>Delete</button>
                    <span style={{ fontSize: '.75rem', fontWeight: 700, color: status.color }}>{status.text}</span>
                    {m.email_error && <span style={{ fontSize: '.75rem', color: 'var(--text-muted)' }}>{m.email_error}</span>}
                  </div>
                )}
              </div>
            );
          })}

          {data.totalPages > 1 && (
            <div style={{ display: 'flex', gap: '.75rem', justifyContent: 'center', alignItems: 'center' }}>
              <button type="button" className="btn btn-secondary btn-sm" disabled={page <= 1 || loading} onClick={() => setPage(page - 1)}>Newer</button>
              <span style={{ fontSize: '.8rem', color: 'var(--text-muted)' }}>Page {page} of {data.totalPages}</span>
              <button type="button" className="btn btn-secondary btn-sm" disabled={page >= data.totalPages || loading} onClick={() => setPage(page + 1)}>Older</button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
