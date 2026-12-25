import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, CheckCheck, Sparkles } from 'lucide-react';
import { useNotifications } from '@/context/NotificationContext';
import { getNotificationLink } from './utils/notificationLinks';
import { notificationAPI } from '@/services/api';
import useLoader from '@/hooks/useLoader';
import LoadError from '@/components/feedback/LoadError';
import { toast } from '@/utils/toast';
import { saveErrorText } from '@/utils/apiError';
import ListSkeleton from '@/components/ui/ListSkeleton';
import FilterPanel from '@/components/ui/FilterPanel';
import NoResults from '@/components/ui/NoResults';
import useServerList, { PERIODS } from '@/hooks/useServerList';
import Pagination from '@/components/ui/Pagination';
import DashSidebar from '@/layouts/sidebar/DashSidebar';
import DashTopbar from '@/layouts/topbar/DashTopbar';
import NotificationList from './components/NotificationList';

const TABS = [
  { id: 'all', label: 'All' },
  { id: 'unread', label: 'Unread' },
  { id: 'settings', label: 'Preferences' },
];

const PAGE_SIZE = 20;
const TYPES = [['Message', 'Messages'], ['Security', 'Security'], ['Approval', 'Approvals'], ['Reminder', 'Reminders'], ['Warning', 'Warnings'], ['Info', 'General']];

const hourText = (h) => new Date(2000, 0, 1, h).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' });

const PREFS = [
  { id: 'message_alerts', label: 'New messages', desc: 'When someone writes to you from your portfolio. The message is always in your inbox, also when this is off.' },
  { id: 'security_alerts', label: 'Sign-ins and security', desc: 'When your account is opened on a device or your password changes. The Activity Log always records it.' },
  { id: 'daily_reminder', label: 'Daily reminder', desc: 'Once a day: today\'s prep, tasks that are due, follow-ups and interviews.' },
];

export default function NotificationsPage() {
  const { notifications, unreadCount, markRead, markAllRead, dismiss } = useNotifications();
  const [activeTab, setActiveTab] = useState('all');
  const list = useServerList(['type', 'since'], PAGE_SIZE);
  const [data, setData] = useState({ items: [], total: 0, canFilter: false });
  const newest = notifications[0]?.id; // a new one arrived: load again
  const { loading, error: loadError, reload } = useLoader(
    () => notificationAPI.getAll({ ...list.query, pageSize: list.size, ...(activeTab === 'unread' && { isRead: false }) }),
    (res) => setData({ items: res.data?.data || [], total: res.data?.total || 0, canFilter: Boolean(res.data?.canFilter) }),
    [list.queryKey, activeTab, newest],
  );
  const [sendingTest, setSendingTest] = useState(false);
  const [prefs, setPrefs] = useState({ message_alerts: true, security_alerts: true });
  const [savingPrefs, setSavingPrefs] = useState(false);
  const [savedMessage, setSavedMessage] = useState('');
  const navigate = useNavigate();

  // Saving is only possible after the saved preferences were loaded, so defaults never replace them.
  const { loading: prefsLoading, error: prefsError, reload: reloadPrefs } = useLoader(
    () => notificationAPI.getSettings(),
    (res) => { if (res.data?.data) setPrefs((prev) => ({ ...prev, ...res.data.data })); }
  );

  const pages = Math.max(1, Math.ceil(data.total / list.size));
  useEffect(() => { if (list.page > pages) list.setPage(pages); }, [list, pages]);

  // Read in the bell means read here too
  const readInBell = new Set(notifications.filter((n) => n.is_read).map((n) => n.id));
  const items = data.items.map((n) => (!n.is_read && readInBell.has(n.id) ? { ...n, is_read: true } : n));

  const readAll = async () => { await markAllRead(); reload(); };
  const remove = async (id) => {
    setData((d) => ({ ...d, items: d.items.filter((n) => n.id !== id), total: d.total - 1 }));
    await dismiss(id);
    reload();
  };
  const filters = [
    { name: 'Type', all: 'All types', options: TYPES, value: list.get('type'), onChange: (v) => list.set('type', v) },
    ...(data.canFilter ? [{ name: 'Period', all: 'Any time', options: PERIODS, value: list.get('since'), onChange: (v) => list.set('since', v) }] : []),
  ];

  const handleTriggerTest = async () => {
    setSendingTest(true);
    try {
      await notificationAPI.sendTest({
        title: 'Security Alert: Device Verification',
        message: 'A new session was authenticated. Review your connected devices.',
        type: 'Security',
        metadata: { resourceType: 'active_devices', link: '/dashboard' },
      });
    } catch (err) {
      toast(saveErrorText(err, 'send the test notification'));
    } finally {
      setSendingTest(false);
    }
  };

  const handleSavePreferences = async () => {
    if (prefsLoading || prefsError) return;
    setSavingPrefs(true);
    try {
      await notificationAPI.updateSettings({ ...prefs, time_zone: Intl.DateTimeFormat().resolvedOptions().timeZone });
      setSavedMessage('Preferences saved successfully!');
      setTimeout(() => setSavedMessage(''), 3000);
    } catch (err) {
      toast(saveErrorText(err, 'save your preferences'));
    } finally {
      setSavingPrefs(false);
    }
  };

  const togglePref = (key) => {
    setPrefs((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const openItem = (item) => {
    if (!item.is_read) {
      markRead(item.id);
      setData((d) => ({ ...d, items: d.items.map((n) => (n.id === item.id ? { ...n, is_read: true } : n)) }));
    }
    const target = getNotificationLink(item);
    if (target !== '/notifications') navigate(target); // one without its own screen is only marked read
  };

  return (
    <div className="dash-layout">
      <DashSidebar active="notifications" />
      <div className="dash-main">
        <DashTopbar title="Notifications" subtitle="Alerts about your account and workspace" />
        <div className="dash-content">
          <div className="ntf-bar">
            <div className="ws-seg" role="group" aria-label="Show">
              {TABS.map((tab) => (
                <button key={tab.id} type="button" onClick={() => { setActiveTab(tab.id); list.setPage(1); }} aria-pressed={activeTab === tab.id}>
                  {tab.label}{tab.id === 'unread' && unreadCount > 0 && <em>{unreadCount}</em>}
                </button>
              ))}
            </div>
            {unreadCount > 0 && activeTab !== 'settings' && (
              <button type="button" className="ws-text-btn" onClick={readAll}><CheckCheck size={16} /> Mark all read</button>
            )}
          </div>

          {activeTab !== 'settings' && (
            <FilterPanel search={data.canFilter ? { value: list.search, onChange: list.setSearch, placeholder: 'Search notifications' } : undefined} filters={filters}
              result={`${data.total} notification${data.total === 1 ? '' : 's'}`} onClear={list.clear} />
          )}

          {activeTab === 'settings' ? (
            <div className="ws-box ntf-prefs">
              {prefsError && <LoadError compact error={prefsError} onRetry={reloadPrefs} what="your saved preferences" />}
              <section>
                <h3 className="ws-group-head">Tell me about</h3>
                {PREFS.filter((item) => prefs[item.id] !== undefined).map((item) => (
                  <label key={item.id} className="ntf-pref">
                    <span><b>{item.label}</b><small>{item.desc}</small></span>
                    <input type="checkbox" role="switch" className="ws-switch" checked={Boolean(prefs[item.id])} onChange={() => togglePref(item.id)} disabled={prefsLoading || Boolean(prefsError)} />
                  </label>
                ))}
                {prefs.daily_reminder && prefs.reminder_hour !== undefined && (
                  <>
                    <label className="ntf-pref">
                      <span><b>Reminder time</b><small>In your own time zone. If the server was asleep, it comes when the server wakes up.</small></span>
                      <select className="filter-select" value={prefs.reminder_hour} onChange={(e) => setPrefs((prev) => ({ ...prev, reminder_hour: Number(e.target.value) }))}>
                        {Array.from({ length: 24 }, (_, h) => <option key={h} value={h}>{hourText(h)}</option>)}
                      </select>
                    </label>
                    <label className="ntf-pref">
                      <span><b>Also by email</b><small>{prefs.email_ready ? 'To the address you sign in with. It uses the same mail settings as your contact form.' : 'Email is not set up on the server yet (SMTP settings on Render).'}</small></span>
                      <input type="checkbox" role="switch" className="ws-switch" checked={Boolean(prefs.reminder_email)} onChange={() => togglePref('reminder_email')} disabled={!prefs.email_ready && !prefs.reminder_email} />
                    </label>
                  </>
                )}
              </section>
              <div className="ntf-prefs-foot">
                <button type="button" className="btn btn-primary btn-sm" onClick={handleSavePreferences} disabled={savingPrefs || prefsLoading || Boolean(prefsError)}>
                  {savingPrefs ? 'Saving…' : 'Save preferences'}
                </button>
                <button type="button" className="btn btn-secondary btn-sm" onClick={handleTriggerTest} disabled={sendingTest}>
                  <Sparkles size={14} /> {sendingTest ? 'Sending…' : 'Send a test'}
                </button>
                {savedMessage && <span className="ntf-saved" role="status">{savedMessage}</span>}
              </div>
            </div>
          ) : loadError ? (
            <LoadError error={loadError} onRetry={reload} what="your notifications" />
          ) : loading && data.items.length === 0 ? (
            <ListSkeleton rows={5} label="Loading notifications" />
          ) : data.items.length === 0 ? (
            <NoResults icon={Bell} list={list} title={activeTab === 'unread' ? "You're all caught up" : 'Nothing here yet'} text={activeTab === 'unread' ? 'Choose All to see your other notifications.' : 'New alerts show here.'} />
          ) : (
            <div className="ws-box">
              <NotificationList items={items} onOpen={openItem} onRemove={remove} />
              <Pagination page={list.page} pages={pages} total={data.total} pageSize={list.size} onPage={(n) => { list.setPage(n); window.scrollTo({ top: 0, behavior: 'smooth' }); }} sizes={[10, 20, 50]} onSize={list.setSize} disabled={loading} />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
