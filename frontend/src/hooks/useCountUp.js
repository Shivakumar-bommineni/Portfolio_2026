import { useEffect, useRef, useState } from 'react';

/** Counts up to `value` when it first arrives (and between updates); instant for reduced motion. */
export default function useCountUp(value) {
  const target = Number(value) || 0;
  const [shown, setShown] = useState(0);
  const from = useRef(0);
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { from.current = target; setShown(target); return undefined; }
    const start = from.current;
    const t0 = performance.now();
    let raf = 0;
    const step = (t) => {
      const p = Math.min(1, Math.max(0, (t - t0) / 900));
      from.current = Math.round(start + (target - start) * (1 - (1 - p) ** 3));
      setShown(from.current);
      if (p < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [target]);
  return shown;
}
