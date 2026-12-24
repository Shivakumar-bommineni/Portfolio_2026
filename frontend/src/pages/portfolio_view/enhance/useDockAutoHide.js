import { useEffect } from "react";

/**
 * Adds `pf-reading` to <html> while the visitor scrolls down and removes it when they scroll up or return to the top.
 * On phones the CSS uses it to tuck away the mode switch and "back to top" so they never cover the text being read.
 */
export default function useDockAutoHide() {
  useEffect(() => {
    const root = document.documentElement;
    let last = window.scrollY;
    const set = (on) => { if (root.classList.contains("pf-reading") !== on) root.classList.toggle("pf-reading", on); };
    const onScroll = () => {
      const y = window.scrollY;
      if (y < 160) set(false);
      else if (Math.abs(y - last) < 10) return;
      else set(y > last);
      last = y;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => { window.removeEventListener("scroll", onScroll); set(false); };
  }, []);
}
