import { useEffect } from "react";

/**
 * Scroll-driven timeline: grows `fillRef` down the rail and toggles `tl-on` / `tl-now` on each `.timeline-item`
 * inside `wrapRef` as the reading line passes its `.timeline-node`. Shared by the classic and 3D views.
 */
export default function useTimelineProgress(wrapRef, fillRef, count) {
  // scroll-driven stage progress: the rail fills as you scroll, each role lights up when reached
  useEffect(() => {
    const wrap = wrapRef.current, fill = fillRef.current;
    if (!wrap || !fill) return undefined;
    const items = [...wrap.querySelectorAll(".timeline-item")];
    let raf = 0;
    const update = () => {
      raf = 0;
      const line = window.innerHeight * 0.6;
      const r = wrap.getBoundingClientRect();
      const h = Math.max(0, Math.min(r.height - 40, line - r.top - 20));
      fill.style.height = `${h}px`;
      let last = -1;
      items.forEach((el, i) => {
        const n = el.querySelector(".timeline-node");
        const y = n ? n.getBoundingClientRect().top + n.offsetHeight / 2 : el.getBoundingClientRect().top;
        const on = y < line;
        if (on) last = i;
        if (el.classList.contains("tl-on") !== on) el.classList.toggle("tl-on", on);
      });
      items.forEach((el, i) => { const now = i === last; if (el.classList.contains("tl-now") !== now) el.classList.toggle("tl-now", now); });
    };
    const req = () => { if (!raf) raf = requestAnimationFrame(update); };
    window.addEventListener("scroll", req, { passive: true });
    window.addEventListener("resize", req);
    update();
    return () => { window.removeEventListener("scroll", req); window.removeEventListener("resize", req); cancelAnimationFrame(raf); };
  }, [wrapRef, fillRef, count]);
}
