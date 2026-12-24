import { useSyncExternalStore } from 'react';

let toasts = [];
let nextId = 1;
const listeners = new Set();
const emit = () => listeners.forEach((l) => l());

export function dismissToast(id) {
  toasts = toasts.filter((t) => t.id !== id);
  emit();
}

export function toast(message, type = 'error') {
  if (toasts.some((t) => t.message === message)) return;
  const id = nextId++;
  toasts = [...toasts.slice(-2), { id, message, type }];
  emit();
  setTimeout(() => dismissToast(id), 7000);
}

const subscribe = (l) => { listeners.add(l); return () => listeners.delete(l); };
export const useToasts = () => useSyncExternalStore(subscribe, () => toasts);
