import { useEffect } from "react";

/**
 * Progressive-enhancement effects for the classic portfolio:
 *  - scroll progress bar + scroll-spy for nav links
 *  - reveal-on-scroll (IntersectionObserver) with stagger
 *  - cursor spotlight + subtle 3D tilt on cards (event delegation, fine pointers only)
 *  - count-up for [data-count] elements
 * All motion is disabled when the user prefers reduced motion.
 */
const REVEAL_SELECTOR =
  ".sec-head, .skill-card-v2, .proj-card-v2, .highlight-card-v2, .contact-link-item, .pf-reveal";
const SPOT_SELECTOR = ".skill-card-v2, .proj-card-v2, .highlight-card-v2, .pf-spot";
const SECTIONS = ["hero", "about", "skills", "experience", "projects", "contact"];

export default function useScrollEffects(enabled) {
  useEffect(() => {
    if (!enabled) return undefined;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    const cleanups = [];

    /* progress + scroll-spy */
    let raf = 0;
    const onScroll = () => {
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        const el = document.documentElement;
        const max = el.scrollHeight - el.clientHeight;
        const bar = document.getElementById("pf-progress");
        if (bar) bar.style.transform = `scaleX(${max > 0 ? Math.min(el.scrollTop / max, 1) : 0})`;

        let current = "hero";
        for (const id of SECTIONS) {
          const s = document.getElementById(id);
          if (s && s.getBoundingClientRect().top <= window.innerHeight * 0.35) current = id;
        }
        document.querySelectorAll(".p-nav-links .nav-link-underline").forEach((b, i) => {
          const id = ["about", "skills", "experience", "projects", "contact"][i];
          if (b.classList.contains("is-active") !== (id === current)) b.classList.toggle("is-active", id === current);
        });
      });
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    cleanups.push(() => {
      window.removeEventListener("scroll", onScroll);
      if (raf) cancelAnimationFrame(raf);
    });

    /* count-up */
    const runCount = (el) => {
      const target = parseFloat(el.dataset.count);
      const suffix = el.dataset.suffix || "";
      const digits = Number.isInteger(target) ? 0 : 1;
      if (Number.isNaN(target)) return;
      if (reduce) {
        el.textContent = `${target}${suffix}`;
        return;
      }
      const t0 = performance.now();
      const dur = 1200;
      const tick = (now) => {
        const p = Math.min((now - t0) / dur, 1);
        const eased = 1 - Math.pow(1 - p, 3);
        el.textContent = `${(target * eased).toFixed(digits)}${suffix}`;
        if (p < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    };

    /* reveal */
    const seen = new WeakSet();
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (!e.isIntersecting) return;
          e.target.classList.add("pf-in");
          e.target.querySelectorAll?.("[data-count]").forEach(runCount);
          if (e.target.matches?.("[data-count]")) runCount(e.target);
          io.unobserve(e.target);
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -6% 0px" }
    );
    const scan = () => {
      document.querySelectorAll(`${REVEAL_SELECTOR}, [data-count]`).forEach((el, i) => {
        if (seen.has(el)) return;
        seen.add(el);
        if (!reduce && el.matches(REVEAL_SELECTOR)) {
          el.classList.add("pf-reveal-item");
          const sibs = el.parentElement ? Array.from(el.parentElement.children).indexOf(el) : i;
          el.style.setProperty("--d", `${Math.min(sibs, 6) * 70}ms`);
        }
        io.observe(el);
      });
    };
    scan();
    const mo = new MutationObserver(scan);
    mo.observe(document.body, { childList: true, subtree: true });
    cleanups.push(() => {
      io.disconnect();
      mo.disconnect();
    });

    /* spotlight + tilt (delegated) */
    if (finePointer && !reduce) {
      const onMove = (e) => {
        const card = e.target.closest?.(SPOT_SELECTOR);
        if (!card) return;
        const r = card.getBoundingClientRect();
        const x = e.clientX - r.left;
        const y = e.clientY - r.top;
        card.style.setProperty("--mx", `${x}px`);
        card.style.setProperty("--my", `${y}px`);
        if (card.classList.contains("proj-card-v2") || card.classList.contains("pf-tilt")) {
          const rx = ((y / r.height) - 0.5) * -5;
          const ry = ((x / r.width) - 0.5) * 6;
          card.style.setProperty("--rx", `${rx.toFixed(2)}deg`);
          card.style.setProperty("--ry", `${ry.toFixed(2)}deg`);
        }
      };
      const onLeave = (e) => {
        const card = e.target.closest?.(SPOT_SELECTOR);
        if (!card) return;
        card.style.setProperty("--rx", "0deg");
        card.style.setProperty("--ry", "0deg");
      };
      document.addEventListener("pointermove", onMove, { passive: true });
      document.addEventListener("pointerout", onLeave, { passive: true });
      cleanups.push(() => {
        document.removeEventListener("pointermove", onMove);
        document.removeEventListener("pointerout", onLeave);
      });
    }

    return () => cleanups.forEach((fn) => fn());
  }, [enabled]);
}
