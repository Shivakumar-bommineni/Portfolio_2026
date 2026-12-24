import { useEffect } from 'react';

/**
 * Hidden owner entry — there is no visible "login" control for visitors.
 *   • Desktop: Ctrl + Shift + L
 *   • Any device: tap the SB logo 5 times within 3 seconds
 * (This only hides the way in. Real protection is the password + backend auth.)
 */
const TAPS = 5;
const WINDOW_MS = 3000;

export default function useSecretLogin(navigate, user) {
  useEffect(() => {
    const go = () => navigate(user ? '/dashboard' : '/login');

    const onKey = (e) => {
      if (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === 'l') {
        e.preventDefault();
        go();
      }
    };

    let taps = [];
    const onClick = (e) => {
      if (!e.target.closest?.('[data-secret-logo]')) return;
      const now = Date.now();
      taps = [...taps.filter((t) => now - t < WINDOW_MS), now];
      if (taps.length >= TAPS) {
        taps = [];
        go();
      }
    };

    window.addEventListener('keydown', onKey);
    document.addEventListener('click', onClick);
    return () => {
      window.removeEventListener('keydown', onKey);
      document.removeEventListener('click', onClick);
    };
  }, [navigate, user]);
}
