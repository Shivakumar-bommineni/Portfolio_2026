import { useEffect, useSyncExternalStore } from 'react';
import api from '@/services/httpClient';
import { useNotifications } from '@/context/NotificationContext';

const MAX_AGE_MS = 60000;
let count = 0;
let loadedAt = 0;
let lastAlertId = null;
const listeners = new Set();

export const setUnreadMessages = (n) => {
  loadedAt = Date.now();
  if (n === count) return;
  count = n;
  listeners.forEach((fn) => fn());
};

const refresh = () => {
  loadedAt = Date.now(); // the menu and the tab bar both ask; one request is enough
  api.get('/messages', { params: { page: 1 } }).then((res) => setUnreadMessages(res.data.unread || 0)).catch(() => {});
};

/** Number of unread contact messages, for the menu badges (the owner only). */
export default function useUnreadMessages(enabled) {
  const { realtimeNotification } = useNotifications();
  const alertId = realtimeNotification?.id;

  useEffect(() => {
    if (!enabled) return;
    const isNewAlert = alertId && alertId !== lastAlertId;
    if (isNewAlert) lastAlertId = alertId;
    if (isNewAlert || Date.now() - loadedAt > MAX_AGE_MS) refresh();
  }, [enabled, alertId]);

  const value = useSyncExternalStore((fn) => { listeners.add(fn); return () => listeners.delete(fn); }, () => count);
  return enabled ? value : 0;
}
