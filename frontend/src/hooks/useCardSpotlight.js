import { useEffect } from 'react';

const SEL = '.stat-card-v2, .action-card, .dev-resource-card, .notes-card, .iq-card';

/** Delegated pointer tracking: feeds --mx/--my to hovered workspace cards. Visual only. */
export default function useCardSpotlight() {
  useEffect(() => {
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return undefined;
    const onMove = (e) => {
      const el = e.target instanceof Element ? e.target.closest(SEL) : null;
      if (!el) return;
      const r = el.getBoundingClientRect();
      el.style.setProperty('--mx', `${e.clientX - r.left}px`);
      el.style.setProperty('--my', `${e.clientY - r.top}px`);
    };
    document.addEventListener('pointermove', onMove, { passive: true });
    return () => document.removeEventListener('pointermove', onMove);
  }, []);
}
