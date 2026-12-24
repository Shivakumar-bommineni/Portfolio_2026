import { useEffect } from "react";

/**
 * React Bits–style effects, written in-house (no extra dependency) and applied by DOM scanning so they work
 * on both the classic and the 3D portfolio:
 *  - BlurText      : section titles blur in word by word
 *  - ScrollReveal  : About paragraphs light up word by word as you scroll
 *  - TiltedCard    : 3D tilt + moving glare on cards
 *  - Magnet        : buttons lean toward the cursor
 * Everything is skipped for prefers-reduced-motion; tilt and magnet only run with a fine pointer.
 */
const TITLE_SEL = ".sec-title, #cyber-about h2, #cyber-skills h2, #cyber-projects h2, #cyber-experience h2, #cyber-services h2, #cyber-contact h2";
const SCROLL_SEL = ".pf-about-grid > div > p";
const TILT_SEL = ".skill-card-v2, .proj-card-v2, .highlight-card-v2, .hero-stat-card, .cyber-glass, .cyber-glass-red";
const MAGNET_SEL = ".btn-primary, .btn-hero-outline, .social-btn-v2, .cyber-btn-primary, .cyber-btn-outline";

const CSS = `
.rb-w { display: inline-block; white-space: pre; }
.rb-blur .rb-w { opacity: 0; filter: blur(12px); transform: translateY(.45em);
  transition: opacity .6s ease calc(var(--i) * 65ms), filter .6s ease calc(var(--i) * 65ms), transform .6s cubic-bezier(.2,.7,.2,1) calc(var(--i) * 65ms); }
.rb-blur.rb-in .rb-w { opacity: 1; filter: blur(0); transform: none; }
.rb-sr .rb-w { opacity: .3; transition: opacity .15s linear; }
.pf-glare { position: absolute; inset: 0; border-radius: inherit; pointer-events: none; opacity: 0; z-index: 3;
  background: radial-gradient(260px circle at var(--gx,50%) var(--gy,50%), rgba(255,255,255,.22), transparent 60%);
  mix-blend-mode: overlay; transition: opacity .25s ease; }
.rb-tilting { transition: transform .12s ease-out !important; will-change: transform; }
.rb-tilting > .pf-glare { opacity: 1; }
@media (prefers-reduced-motion: reduce) {
  .rb-blur .rb-w { opacity: 1; filter: none; transform: none; transition: none; }
  .rb-sr .rb-w { opacity: 1 !important; }
}
`;

function splitWords(el) {
  if (el.dataset.rbSplit) return el.querySelectorAll(".rb-w");
  el.dataset.rbSplit = "1";
  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  const nodes = [];
  while (walker.nextNode()) if (walker.currentNode.nodeValue.trim()) nodes.push(walker.currentNode);
  let i = 0;
  nodes.forEach((n) => {
    const frag = document.createDocumentFragment();
    n.nodeValue.split(/(\s+)/).forEach((part) => {
      if (!part) return;
      if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(" ")); return; }
      const s = document.createElement("span");
      s.className = "rb-w"; s.style.setProperty("--i", String(i++)); s.textContent = part;
      frag.appendChild(s);
    });
    n.parentNode.replaceChild(frag, n);
  });
  el.setAttribute("aria-label", el.textContent.replace(/\s+/g, " ").trim());
  return el.querySelectorAll(".rb-w");
}

export default function useTextAndTiltEffects(enabled = true) {
  useEffect(() => {
    if (!enabled) return undefined;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    const cleanups = [];

    if (!document.getElementById("rb-styles")) {
      const st = document.createElement("style"); st.id = "rb-styles"; st.textContent = CSS; document.head.appendChild(st);
    }

    /* BlurText + ScrollReveal via scanning */
    const titleIO = new IntersectionObserver((es) => es.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add("rb-in"); titleIO.unobserve(e.target); }
    }), { threshold: 0.4 });
    const srSet = new Set();
    let paintNow = () => {};
    const srIO = new IntersectionObserver((es) => { es.forEach((e) => { e.isIntersecting ? srSet.add(e.target) : srSet.delete(e.target); }); paintNow(); }, { rootMargin: "100px" });

    const seenT = new WeakSet(), seenS = new WeakSet();
    const scan = () => {
      if (reduce) return;
      document.querySelectorAll(TITLE_SEL).forEach((el) => {
        if (seenT.has(el)) return;
        seenT.add(el);
        splitWords(el); el.classList.add("rb-blur"); titleIO.observe(el);
      });
      document.querySelectorAll(SCROLL_SEL).forEach((el) => {
        if (seenS.has(el)) return;
        seenS.add(el);
        splitWords(el); el.classList.add("rb-sr"); srIO.observe(el);
      });
      if (fine) {
        document.querySelectorAll(TILT_SEL).forEach((el) => {
          el.dataset.rbTilt = "1";
          if (el.querySelector(":scope > .pf-glare")) return;
          if (getComputedStyle(el).position === "static") el.style.position = "relative";
          const g = document.createElement("span"); g.className = "pf-glare"; g.setAttribute("aria-hidden", "true");
          el.appendChild(g);
        });
      }
    };
    scan();
    const mo = new MutationObserver(scan);
    mo.observe(document.body, { childList: true, subtree: true });
    cleanups.push(() => { mo.disconnect(); titleIO.disconnect(); srIO.disconnect(); });

    /* scroll-linked word reveal */
    let raf = 0;
    const paint = () => {
      raf = 0;
      const vh = window.innerHeight;
      srSet.forEach((el) => {
        const r = el.getBoundingClientRect();
        const p = Math.min(1, Math.max(0, (vh * 0.95 - r.top) / (vh * 0.24 + r.height * 0.5)));
        const words = el.querySelectorAll(".rb-w");
        const n = words.length;
        words.forEach((w, i) => { w.style.opacity = String(0.3 + 0.7 * Math.min(1, Math.max(0, p * (n + 6) - i) / 4)); });
      });
    };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(paint); };
    paintNow = onScroll;
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    cleanups.push(() => { window.removeEventListener("scroll", onScroll); window.removeEventListener("resize", onScroll); if (raf) cancelAnimationFrame(raf); });

    /* TiltedCard + Magnet (delegated, fine pointer only) */
    if (fine && !reduce) {
      let tilted = null, magnet = null;
      const reset = (el) => { if (!el) return; el.classList.remove("rb-tilting"); el.style.removeProperty("transform"); };
      const onMove = (e) => {
        const card = e.target.closest?.(TILT_SEL);
        if (tilted && tilted !== card) { reset(tilted); tilted = null; }
        if (card && card.dataset.rbTilt) {
          const r = card.getBoundingClientRect();
          const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
          card.classList.add("rb-tilting");
          card.style.setProperty("transform", `perspective(900px) rotateX(${((0.5 - y) * 7).toFixed(2)}deg) rotateY(${((x - 0.5) * 9).toFixed(2)}deg) translateY(-3px)`, "important");
          card.style.setProperty("--gx", `${(x * 100).toFixed(0)}%`);
          card.style.setProperty("--gy", `${(y * 100).toFixed(0)}%`);
          tilted = card;
        }
        const btn = e.target.closest?.(MAGNET_SEL);
        if (magnet && magnet !== btn) { magnet.style.translate = ""; magnet = null; }
        if (btn) {
          const r = btn.getBoundingClientRect();
          btn.style.transition = "translate .15s ease-out";
          btn.style.translate = `${((e.clientX - (r.left + r.width / 2)) * 0.22).toFixed(1)}px ${((e.clientY - (r.top + r.height / 2)) * 0.3).toFixed(1)}px`;
          magnet = btn;
        }
      };
      const onLeaveWin = () => { reset(tilted); tilted = null; if (magnet) { magnet.style.translate = ""; magnet = null; } };
      document.addEventListener("pointermove", onMove, { passive: true });
      document.addEventListener("mouseleave", onLeaveWin);
      cleanups.push(() => { document.removeEventListener("pointermove", onMove); document.removeEventListener("mouseleave", onLeaveWin); reset(tilted); });
    }

    return () => cleanups.forEach((fn) => fn());
  }, [enabled]);
}
