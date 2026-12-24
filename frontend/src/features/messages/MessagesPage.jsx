import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Mail, MailOpen, RefreshCw, Reply, Send, Trash2 } from 'lucide-react';
import DashSidebar from '@/layouts/sidebar/DashSidebar';
import DashTopbar from '@/layouts/topbar/DashTopbar';
import api from '@/services/httpClient';
import useLoader from '@/hooks/useLoader';
import useServerList, { PERIODS } from '@/hooks/useServerList';
import useMediaQuery from '@/hooks/useMediaQuery';
import LoadError from '@/components/feedback/LoadError';
import ListSkeleton from '@/components/ui/ListSkeleton';
import NoResults from '@/components/ui/NoResults';
import Pagination from '@/components/ui/Pagination';
import FilterPanel from '@/components/ui/FilterPanel';
import Sheet from '@/components/ui/Sheet';
import { toast } from '@/utils/toast';
import { askConfirm } from '@/utils/confirm';
import { isGone, saveErrorText } from '@/utils/apiError';
import { daysAgo, fullDate, timeAgo } from '@/utils/timeAgo';
import { setUnreadMessages } from './useUnreadMessages';

const EMAIL_STATUS = {
  sent: { text: 'Emailed to you', tone: '#10b981' },
  failed: { text: 'Email failed', tone: '#ef4444' },
  off: { text: 'Email not set up', tone: '#f59e0b' },
  pending: { text: 'Sending email…', tone: '#64748b' },
};
const AVATAR_TONES = ['#3b82f6', '#8b5cf6', '#10b981', '#f59e0b', '#ec4899', '#06b6d4'];
const REFRESH_MS = 30000;
const PAGE_SIZE = 20;

function Avatar({ name }) {
  const words = name.trim().split(/\s+/);
  const initials = `${words[0]?.[0] || '?'}${words.length > 1 ? words[words.length - 1][0] : ''}`.toUpperCase();
  const tone = AVATAR_TONES[[...name].reduce((sum, ch) => sum + ch.charCodeAt(0), 0) % AVATAR_TONES.length];
  return <span className="msg-avatar" style={{ '--tone': tone }} aria-hidden="true">{initials}</span>;
}

function MessageRow({ m, selected, onOpen }) {
  return (
    <li>
      <button type="button" className={`msg-row${m.is_read ? '' : ' is-unread'}${selected ? ' is-selected' : ''}`} onClick={() => onOpen(m)} aria-current={selected || undefined}>
        <Avatar name={m.name} />
        <span className="msg-row-text">
          <span className="msg-row-top">
            <b>{m.name}{!m.is_read && <span className="ws-sr">, unread</span>}</b>
            <time dateTime={m.created_at} title={fullDate(m.created_at)}>{timeAgo(m.created_at)}</time>
          </span>
          <span className="msg-row-mail">{m.email}</span>
          <span className="msg-row-body">{m.message}</span>
        </span>
        {!m.is_read && <span className="ntf-dot" aria-hidden="true" />}
      </button>
    </li>
  );
}

function MessageBody({ m }) {
  const status = EMAIL_STATUS[m.email_status] || EMAIL_STATUS.pending;
  return (
    <>
      <div className="msg-head">
        <Avatar name={m.name} />
        <div>
          <h2>{m.name}</h2>
          <a href={`mailto:${encodeURIComponent(m.email)}`}>{m.email}</a>
          <div className="msg-meta">
            <time dateTime={m.created_at}>{fullDate(m.created_at)}</time>
            <span className="ws-chip" style={{ '--tone': status.tone }}>{status.text}</span>
          </div>
        </div>
      </div>
      <p className="msg-text">{m.message}</p>
      {m.email_error && m.email_status !== 'sent' && <p className="msg-note">{m.email_error}</p>}
    </>
  );
}

function MessageActions({ m, busy, onResend, onRemove }) {
  return (
    <div className="msg-actions">
      <a className="btn btn-primary btn-sm" href={`mailto:${encodeURIComponent(m.email)}?subject=${encodeURIComponent('Re: your message on my portfolio')}`}><Reply size={16} /> Reply</a>
      {m.email_status !== 'sent' && (
        <button type="button" className="btn btn-secondary btn-sm" onClick={() => onResend(m.id)} disabled={busy}><Send size={15} /> {busy ? 'Sending…' : 'Email it to me'}</button>
      )}
      <button type="button" className="btn btn-secondary btn-sm is-danger" onClick={() => onRemove(m.id)}><Trash2 size={15} /> Delete</button>
    </div>
  );
}

export default function MessagesPage() {
  const twoPanes = useMediaQuery('(min-width: 1100px)');
  const [params, setParams] = useSearchParams(); // ?open=<id> from a notification or the dashboard
  const list = useServerList(['filter', 'since'], PAGE_SIZE);
  const { page, setPage } = list;
  const [data, setData] = useState({ messages: [], unread: 0, total: 0, totalPages: 1 });
  const [openId, setOpenId] = useState(null);
  const [busy, setBusy] = useState(null);
  const { loading, error, reload } = useLoader(
    () => api.get('/messages', { params: { ...list.query, size: list.size } }),
    (res) => { setData({ ...res.data, messages: res.data.messages || [], unread: res.data.unread || 0 }); setUnreadMessages(res.data.unread || 0); },
    [list.queryKey],
  );

  // New messages also raise a notification; this keeps the open list current
  useEffect(() => {
    const timer = setInterval(() => { if (!document.hidden) reload(); }, REFRESH_MS);
    return () => clearInterval(timer);
  }, [reload]);

  const { messages } = data;
  const [shown, setShown] = useState(null);
  // `shown` stays while the sheet slides away, and while an opened message leaves the unread list
  const selected = openId ? messages.find((m) => m.id === openId) || (shown?.id === openId ? shown : null) : null;
  if (selected && selected !== shown) setShown(selected);

  const patch = (id, changes) => setData((d) => ({ ...d, messages: d.messages.map((m) => (m.id === id ? { ...m, ...changes } : m)) }));

  const open = async (m) => {
    setOpenId(m.id);
    if (m.is_read) return;
    try {
      await api.put(`/messages/${m.id}/read`);
      const unread = Math.max(data.unread - 1, 0);
      patch(m.id, { is_read: true });
      setData((d) => ({ ...d, unread }));
      setUnreadMessages(unread);
    } catch {
      // it stays unread and can be marked next time
    }
  };

  // A link such as ?open=<id> (a notification, the dashboard) opens that message once
  const wanted = params.get('open');
  const lookedFor = useRef('');
  useEffect(() => {
    if (!wanted || loading || error) return;
    const m = messages.find((x) => x.id === wanted);
    if (!m && lookedFor.current !== wanted) { // it may have just arrived: load the newest page once
      lookedFor.current = wanted;
      if (page === 1) reload(); else setPage(1);
      return;
    }
    if (m) open(m); else toast('That message is older or was deleted. Search for it here.');
    setParams((old) => { const next = new URLSearchParams(old); next.delete('open'); return next; }, { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [wanted, messages, loading, error]);

  // The last page can disappear, e.g. when its messages were read or deleted
  useEffect(() => { if (page > data.totalPages) setPage(data.totalPages); }, [page, data.totalPages]);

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
    if (!(await askConfirm({ title: 'Delete this message?', text: 'This cannot be undone.' }))) return;
    try {
      await api.delete(`/messages/${id}`);
    } catch (err) {
      if (!isGone(err)) { toast(saveErrorText(err, 'delete the message')); return; }
    }
    setOpenId(null);
    if (messages.length === 1 && page > 1) setPage(page - 1);
    else reload();
  };

  const groups = [
    ['Today', messages.filter((m) => daysAgo(m.created_at) <= 0)],
    ['Earlier', messages.filter((m) => daysAgo(m.created_at) > 0)],
  ].filter(([, list]) => list.length > 0);
  const turnPage = (n) => { setOpenId(null); setPage(n); };
  const filters = [
    { name: 'Show', all: 'All messages', options: [['unread', 'Unread']], value: list.get('filter'), onChange: (v) => { setOpenId(null); list.set('filter', v); } },
    { name: 'Period', all: 'Any time', options: PERIODS, value: list.get('since'), onChange: (v) => list.set('since', v) },
  ];
  const actions = (m) => <MessageActions m={m} busy={busy === m.id} onResend={resend} onRemove={remove} />;

  return (
    <div className="dash-layout">
      <DashSidebar active="messages" />
      <div className="dash-main">
        <DashTopbar title="Messages" subtitle="From your portfolio's contact form">
          <button type="button" className="ws-icon-btn has-border" onClick={reload} disabled={loading} aria-label="Refresh messages" title="Refresh">
            <RefreshCw size={17} className={loading ? 'ws-spin' : ''} />
          </button>
        </DashTopbar>

        <div className="dash-content">
          {data.canFilter && (
            <FilterPanel search={{ value: list.search, onChange: list.setSearch, placeholder: 'Search name, email or text' }} filters={filters}
              result={`${data.total} message${data.total === 1 ? '' : 's'}`} onClear={list.clear} />
          )}

          {loading && messages.length === 0 ? (
            <ListSkeleton rows={5} label="Loading messages" />
          ) : error ? (
            <LoadError error={error} onRetry={reload} what="your messages" />
          ) : messages.length === 0 && !selected ? (
            <NoResults icon={Mail} list={list} title="No messages yet" text="Messages from your portfolio's contact form appear here." />
          ) : (
            <div className="msg-layout">
              <div className="ws-box msg-list">
                <div className="ws-box-head">
                  <strong>Inbox</strong>
                  {data.unread > 0 && <span className="ws-badge">{data.unread} unread</span>}
                  {!data.canFilter && data.total > 0 && <span className="ntf-count">{data.total} message{data.total === 1 ? '' : 's'}</span>}
                </div>
                {groups.map(([label, list]) => (
                  <section key={label} aria-label={label}>
                    <h3 className="ws-group-head">{label}</h3>
                    <ul>{list.map((m) => <MessageRow key={m.id} m={m} selected={m.id === openId} onOpen={open} />)}</ul>
                  </section>
                ))}
                <Pagination page={page} pages={data.totalPages} total={data.total} pageSize={data.pageSize || PAGE_SIZE} onPage={turnPage} disabled={loading}
                  {...(data.canFilter && { sizes: [10, 20, 50], onSize: list.setSize })} />
              </div>
              {twoPanes && (
                <div className="ws-box msg-pane">
                  {selected ? (
                    <article key={selected.id} className="msg-open"><MessageBody m={selected} />{actions(selected)}</article>
                  ) : (
                    <div className="ws-empty">
                      <span className="ws-tile" style={{ '--tone': '#3b82f6' }}><MailOpen size={20} /></span>
                      <b>Select a message</b><p>Choose a message on the left to read and answer it.</p>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
      <Sheet open={!twoPanes && Boolean(selected)} onClose={() => setOpenId(null)} title="Message" footer={shown && actions(shown)} className="msg-sheet">
        {shown && <MessageBody m={shown} />}
      </Sheet>
    </div>
  );
}
