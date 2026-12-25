import { useEffect, useRef } from 'react';
import { io } from 'socket.io-client';
import { authAPI } from '@/services/api';
import { useAuth } from './AuthContext';
import { useNotifications } from './NotificationContext';

const SOCKET_URL = import.meta.env.VITE_API_URL || 'https://portfolio-2026-arz2.onrender.com';
const RETRY_MS = [3000, 10000, 30000, 60000];

/** Live notifications. Stays connected for as long as somebody is signed in. */
export function SocketProvider({ children }) {
  const { user, logout } = useAuth();
  const { addNotification, fetchNotifications } = useNotifications();
  const userId = user?.id;
  const handlers = useRef({});
  handlers.current = { logout, addNotification, fetchNotifications };

  useEffect(() => {
    if (!userId) return undefined;
    let retryTimer = 0;
    let refused = 0;
    let wasConnected = false;

    const socket = io(SOCKET_URL, {
      // Asked again for every (re)connection: an access token lasts only 15 minutes, and getMe renews it when needed
      auth: (send) => {
        authAPI.getMe().then((res) => send({ token: res.data?.user?.accessToken })).catch(() => send({}));
      },
      withCredentials: true,
      transports: ['websocket', 'polling'],
    });

    socket.on('connect', () => {
      refused = 0;
      if (wasConnected) handlers.current.fetchNotifications(); // whatever arrived while it was away
      wasConnected = true;
    });

    // socket.io retries a lost connection by itself, but not one the server refused
    socket.on('connect_error', () => {
      if (socket.active) return;
      clearTimeout(retryTimer);
      retryTimer = setTimeout(() => socket.connect(), RETRY_MS[Math.min(refused, RETRY_MS.length - 1)]);
      refused += 1;
    });

    socket.on('ReceiveNotification', (notification) => handlers.current.addNotification(notification));
    socket.on('UnreadCountUpdated', () => handlers.current.fetchNotifications());
    socket.on('ForceLogout', (payload) => {
      window.dispatchEvent(new CustomEvent('app:force-logout', { detail: payload }));
      handlers.current.logout?.(true);
    });

    return () => {
      clearTimeout(retryTimer);
      socket.disconnect();
    };
  }, [userId]);

  return children;
}
