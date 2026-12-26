import { useContext, useEffect } from 'react';
import { UNSAFE_NavigationContext as NavigationContext } from 'react-router-dom';
import { canLeave, setUnsaved } from '@/utils/unsaved';

/**
 * Asks before unsaved edits are lost: on links and buttons that open another page, on Back / Forward (utils/unsaved.js),
 * on Sign out (useSignOut), and when the tab is closed or reloaded.
 */
export default function useUnsavedChanges(dirty) {
  const { navigator } = useContext(NavigationContext);

  useEffect(() => {
    if (!dirty) return undefined;
    setUnsaved(true);
    const push = navigator.push;
    navigator.push = async (to, ...rest) => {
      const target = typeof to === 'string' ? to.split('#')[0] : `${to.pathname}${to.search || ''}`;
      // The query string counts: /resume and /resume?version=2 show different documents
      if (target === window.location.pathname + window.location.search || await canLeave()) push.call(navigator, to, ...rest);
    };
    const onUnload = (e) => { e.preventDefault(); e.returnValue = ''; };
    window.addEventListener('beforeunload', onUnload);
    return () => {
      navigator.push = push;
      setUnsaved(false);
      window.removeEventListener('beforeunload', onUnload);
    };
  }, [dirty, navigator]);
}
