const readMeta = (value) => {
  try { return (typeof value === 'string' ? JSON.parse(value) : value) || {}; } catch { return {}; }
};
const isOwnPage = (link) => typeof link === 'string' && /^\/(?!\/)/.test(link);

/** The pages of notifications about workspace items, by source_type or metadata.resourceType. */
const PAGES = { learning: '/learning', todos: '/todos', projects: '/projects', notes: '/notes', interview: '/interview', bookmarks: '/bookmarks', resume: '/resume', portfolio: '/portfolio-editor' };

/** The screen a tap on a notification opens; '/notifications' when it has no screen of its own. */
export function getNotificationLink(notif) {
  if (!notif) return '/notifications';
  const meta = readMeta(notif.metadata_json);

  if (meta.messageId) return `/messages?open=${encodeURIComponent(meta.messageId)}`;
  if (meta.action === 'two_step') return '/security';
  if (notif.type === 'Security' || notif.source_type === 'auth.security' || meta.resourceType === 'active_devices') {
    // Sign-ins and devices are in the activity log; a password change is there under "Changes"
    return meta.action === 'change_password' ? '/activity?type=changes' : '/activity?type=signins';
  }
  if (notif.type === 'Approval' || meta.resourceType === 'active_users') return notif.for_role === 'super_admin' ? '/super-admin' : '/admin';
  const page = PAGES[meta.resourceType] || PAGES[notif.source_type];
  if (page) return page;
  return isOwnPage(meta.link) ? meta.link : '/notifications';
}
