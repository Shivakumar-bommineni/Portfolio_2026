import { useState } from 'react';
import { DatabaseBackup, History, KeyRound, LogIn, LogOut, Pencil, Plus, RefreshCw, ShieldAlert, Trash2 } from 'lucide-react';
import DashSidebar from '@/layouts/sidebar/DashSidebar';
import DashTopbar from '@/layouts/topbar/DashTopbar';
import api from '@/services/httpClient';
import useLoader from '@/hooks/useLoader';
import useServerList, { PERIODS } from '@/hooks/useServerList';
import useMediaQuery, { PHONE } from '@/hooks/useMediaQuery';
import LoadError from '@/components/feedback/LoadError';
import ListSkeleton from '@/components/ui/ListSkeleton';
import NoResults from '@/components/ui/NoResults';
import Pagination from '@/components/ui/Pagination';
import FilterPanel from '@/components/ui/FilterPanel';
import { fullDate, timeAgo } from '@/utils/timeAgo';

const PAGE_SIZE = 25;
const TYPES = [['alerts', 'Alerts'], ['signins', 'Sign-ins'], ['changes', 'Changes']]; // the server sorts them, see getAuditLogs
const ALERTS = ['LOGIN_FAILED', 'ACCOUNT_LOCKED', 'LOGIN_BLOCKED_OTHER_DEVICE', 'CHANGE_PASSWORD_FAILED', 'TWO_STEP_FAILED', 'LOGIN_RECOVERY_CODE', 'TWO_STEP_DISABLED'];
const NAMES = {
  TWO_STEP_FAILED: 'Two-step check failed', TWO_STEP_ENABLED: 'Two-step login turned on', TWO_STEP_DISABLED: 'Two-step login turned off',
  TWO_STEP_NEW_RECOVERY_CODES: 'New recovery codes made', LOGIN_RECOVERY_CODE: 'Recovery code used to sign in',
};

const label = (action) => {
  if (NAMES[action]) return NAMES[action];
  const text = action.replace(/_/g, ' ').toLowerCase();
  return text.charAt(0).toUpperCase() + text.slice(1);
};

/** Icon and colour of an activity. */
const lookOf = (action) => {
  if (ALERTS.includes(action)) return [ShieldAlert, '#ef4444'];
  if (/PASSWORD|TWO_STEP/.test(action)) return [KeyRound, '#f59e0b'];
  if (/^BACKUP/.test(action)) return [DatabaseBackup, '#3b82f6'];
  if (/LOGOUT|SIGN_OUT/.test(action)) return [LogOut, '#64748b'];
  if (/LOGIN|SESSION/.test(action)) return [LogIn, '#10b981'];
  if (/DELETE|REMOVE/.test(action)) return [Trash2, '#ef4444'];
  if (/CREATE|ADD/.test(action)) return [Plus, '#3b82f6'];
  if (/UPDATE|EDIT|SAVE/.test(action)) return [Pencil, '#8b5cf6'];
  return [History, '#3b82f6'];
};

/** "…Windows NT 10.0…Chrome/…" → "Chrome on Windows"; names the app already made are kept. */
const device = (text = '') => {
  if (!text.startsWith('Mozilla/')) return text || '—';
  const browser = /Edg\//.test(text) ? 'Edge' : /Chrome\//.test(text) ? 'Chrome' : /Firefox\//.test(text) ? 'Firefox' : /Safari\//.test(text) ? 'Safari' : 'Browser';
  const os = /Windows/.test(text) ? 'Windows' : /Android/.test(text) ? 'Android' : /iPhone|iPad/.test(text) ? 'iOS' : /Mac OS/.test(text) ? 'macOS' : /Linux/.test(text) ? 'Linux' : 'unknown system';
  return `${browser} on ${os}`;
};

function Activity({ action }) {
  const [Icon, tone] = lookOf(action);
  return (
    <span className="log-name">
      <span className="ws-tile" style={{ '--tone': tone }} aria-hidden="true"><Icon size={16} /></span>
      <b className={ALERTS.includes(action) ? 'is-alert' : ''}>{label(action)}</b>
    </span>
  );
}

function PhoneList({ logs }) {
  return (
    <ul className="log-list">
      {logs.map((l) => (
        <li key={l.id}>
          <div className="log-top"><Activity action={l.action} /><time dateTime={l.created_at} title={fullDate(l.created_at)}>{timeAgo(l.created_at)}</time></div>
          <div className="log-more">{l.actor_name || 'Unknown visitor'} · {device(l.details?.device)}</div>
          <div className="log-more">{fullDate(l.created_at)}{l.ip_address && ` · IP ${l.ip_address}`}</div>
        </li>
      ))}
    </ul>
  );
}

function Table({ logs }) {
  return (
    <div className="log-table">
      <table>
        <thead><tr>{['Activity', 'Who', 'Device', 'IP address', 'When'].map((h) => <th key={h}>{h}</th>)}</tr></thead>
        <tbody>
          {logs.map((l) => (
            <tr key={l.id}>
              <td><Activity action={l.action} /></td>
              <td>{l.actor_name || 'Unknown visitor'}</td>
              <td>{device(l.details?.device)}</td>
              <td className="is-num">{l.ip_address || '—'}</td>
              <td className="is-num">{fullDate(l.created_at)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function ActivityLogPage() {
  const phone = useMediaQuery(PHONE);
  const list = useServerList(['type', 'since'], PAGE_SIZE);
  const [logs, setLogs] = useState([]);
  const [info, setInfo] = useState({ total: 0, totalPages: 1, canFilter: false });
  const { loading, error, reload } = useLoader(
    () => api.get('/super-admin/audit-logs', { params: { ...list.query, limit: list.size } }),
    (res) => { setLogs(res.data.logs || []); setInfo({ total: res.data.total || 0, totalPages: res.data.totalPages || 1, canFilter: Boolean(res.data.canFilter) }); },
    [list.queryKey],
  );

  const filters = [
    { name: 'Kind', all: 'All activity', options: TYPES, value: list.get('type'), onChange: (v) => list.set('type', v) },
    { name: 'Period', all: 'Any time', options: PERIODS, value: list.get('since'), onChange: (v) => list.set('since', v) },
  ];

  return (
    <div className="dash-layout">
      <DashSidebar active="activity" />
      <div className="dash-main">
        <DashTopbar title="Activity Log" subtitle="Sign-ins and changes, kept for 90 days">
          <button type="button" className="ws-icon-btn has-border" onClick={reload} disabled={loading} aria-label="Refresh activity" title="Refresh">
            <RefreshCw size={17} className={loading ? 'ws-spin' : ''} />
          </button>
        </DashTopbar>

        <div className="dash-content">
          {info.canFilter && (
            <FilterPanel search={{ value: list.search, onChange: list.setSearch, placeholder: 'Search activity, person, device or IP' }} filters={filters}
              result={`${info.total.toLocaleString('en-IN')} entr${info.total === 1 ? 'y' : 'ies'}`} onClear={list.clear} />
          )}

          {loading && logs.length === 0 ? (
            <ListSkeleton rows={6} label="Loading activity" />
          ) : error ? (
            <LoadError error={error} onRetry={reload} what="the activity log" />
          ) : logs.length === 0 ? (
            <NoResults icon={History} list={list} title="No activity yet" text="Sign-ins and changes on your account show here." />
          ) : (
            <div className="ws-box">
              {phone ? <PhoneList logs={logs} /> : <Table logs={logs} />}
              <Pagination page={list.page} pages={info.totalPages} total={info.total} pageSize={list.size} onPage={list.setPage} sizes={[25, 50, 100]} onSize={list.setSize} disabled={loading} />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
