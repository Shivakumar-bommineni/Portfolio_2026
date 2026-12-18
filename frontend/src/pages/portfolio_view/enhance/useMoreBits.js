import { useEffect } from "react";

/**
 * More React Bits–style effects (in-house, DOM-driven, no dependency):
 *  - DecryptedText  : `.sec-tag` labels scramble into place when revealed
 *  - ScrollVelocity : the tech marquee speeds up with scroll speed
 *  - Timeline       : experience items slide in alternately and the node pops
 *  - ClickSpark     : small sparks burst where you click
 *  - BlobCursor     : a soft follower that grows over links/buttons/cards
 *  - Jelly chips    : chips/pills wobble on hover
 *  - Float parallax : hero satellite chips drift with the mouse
 * Skipped entirely for prefers-reduced-motion; pointer effects need a fine pointer.
 */
const CSS = `
.rb-slide { opacity: 0; transition: opacity .7s ease, transform .8s cubic-bezier(.2,.8,.2,1); }
.rb-slide.rb-from-l { transform: translateX(-46px); }
.rb-slide.rb-from-r { transform: translateX(46px); }
.rb-slide.rb-in { opacity: 1; transform: none; }
.rb-slide .timeline-node { transform: scale(.4); transition: transform .6s cubic-bezier(.3,1.6,.5,1) .25s; }
.rb-slide.rb-in .timeline-node { transform: scale(1); }
@keyframes rbJelly { 0%{transform:scale(1)} 30%{transform:scale(1.14,.88)} 50%{transform:scale(.92,1.1)} 70%{transform:scale(1.05,.97)} 100%{transform:scale(1)} }
.pf-chip:hover, .hero-tech-pill:hover, .satellite-chip:hover { animation: rbJelly .55s ease; }
.rb-cursor { position: fixed; left: 0; top: 0; width: 26px; height: 26px; margin: -13px 0 0 -13px; border-radius: 50%; pointer-events: none; z-index: 9998;
  background: color-mix(in srgb, var(--primary, #6366f1) 55%, transparent); mix-blend-mode: screen; opacity: 0;
  transition: width .25s, height .25s, margin .25s, opacity .3s, background .25s; will-change: transform; }
.rb-cursor.on { opacity: .55; }
.rb-cursor.big { width: 58px; height: 58px; margin: -29px 0 0 -29px; opacity: .3; }
.rb-spark { position: fixed; z-index: 9999; pointer-events: none; width: 2px; height: 12px; border-radius: 2px; background: var(--primary, #6366f1); }
@media (prefers-reduced-motion: reduce) { .rb-slide { opacity: 1; transform: none !important; } }
`;
const GLYPHS = "01<>/{}[]_#$%&*+=";

export default function useMoreBits(enabled = true) {
  useEffect(() => {
    if (!enabled) return undefined;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) return undefined;
    const fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    const cleanups = [];
    if (!document.getElementById("rb-styles-2")) {
      const st = document.createElement("style"); st.id = "rb-styles-2"; st.textContent = CSS; document.head.appendChild(st);
    }

    /* DecryptedText + Timeline slide (reveal-driven) */
    const decrypt = (el) => {
      const node = el.firstChild; if (!node || node.nodeType !== 3) return;
      const text = el.dataset.rbText || node.nodeValue; el.dataset.rbText = text;
      const t0 = performance.now(), dur = 700;
      const tick = (now) => {
        const p = Math.min(1, (now - t0) / dur);
        node.nodeValue = text.split("").map((ch, i) => (ch === " " || i < p * text.length ? ch : GLYPHS[(Math.random() * GLYPHS.length) | 0])).join("");
        if (p < 1) requestAnimationFrame(tick); else node.nodeValue = text;
      };
      requestAnimationFrame(tick);
    };
    const io = new IntersectionObserver((es) => es.forEach((e) => {
      if (!e.isIntersecting) return;
      if (e.target.matches(".sec-tag")) decrypt(e.target);
      else e.target.classList.add("rb-in");
      io.unobserve(e.target);
    }), { threshold: 0.3 });
    const seen = new WeakSet();
    const scan = () => {
      document.querySelectorAll(".sec-tag").forEach((el) => { if (!seen.has(el)) { seen.add(el); io.observe(el); } });
      document.querySelectorAll(".timeline-item").forEach((el, i) => {
        if (seen.has(el)) return; seen.add(el);
        el.classList.add("rb-slide", i % 2 ? "rb-from-r" : "rb-from-l"); io.observe(el);
      });
    };
    scan();
    const mo = new MutationObserver(scan); mo.observe(document.body, { childList: true, subtree: true });
    cleanups.push(() => { io.disconnect(); mo.disconnect(); });

    /* ScrollVelocity marquee */
    let lastY = window.scrollY, rate = 1, raf = 0;
    const loop = () => {
      const y = window.scrollY, v = Math.abs(y - lastY); lastY = y;
      const target = 1 + Math.min(v * 0.35, 6);
      rate += (target - rate) * 0.12;
      document.querySelectorAll(".pf-marquee-track").forEach((t) => t.getAnimations?.().forEach((a) => { a.playbackRate = rate; }));
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    cleanups.push(() => cancelAnimationFrame(raf));

    if (fine) {
      /* ClickSpark */
      const onClick = (e) => {
        for (let i = 0; i < 9; i++) {
          const s = document.createElement("span"); s.className = "rb-spark";
          const a = (i / 9) * Math.PI * 2 + Math.random() * 0.4, d = 22 + Math.random() * 16;
          s.style.left = `${e.clientX}px`; s.style.top = `${e.clientY}px`;
          document.body.appendChild(s);
          const anim = s.animate([
            { transform: `translate(-50%,-50%) rotate(${a}rad) translateY(-6px)`, opacity: 1 },
            { transform: `translate(-50%,-50%) rotate(${a}rad) translateY(-${d}px) scaleY(.2)`, opacity: 0 },
          ], { duration: 520, easing: "cubic-bezier(.2,.7,.3,1)" });
          anim.onfinish = () => s.remove();
        }
      };
      document.addEventListener("click", onClick);
      cleanups.push(() => document.removeEventListener("click", onClick));

      /* BlobCursor */
      const dot = document.createElement("div"); dot.className = "rb-cursor"; dot.setAttribute("aria-hidden", "true");
      document.body.appendChild(dot);
      let cx = 0, cy = 0, tx = 0, ty = 0, cr = 0;
      const follow = () => { cx += (tx - cx) * 0.18; cy += (ty - cy) * 0.18; dot.style.transform = `translate(${cx}px,${cy}px)`; cr = requestAnimationFrame(follow); };
      cr = requestAnimationFrame(follow);
      const onMove = (e) => {
        tx = e.clientX; ty = e.clientY; dot.classList.add("on");
        dot.classList.toggle("big", !!e.target.closest?.("a, button, [role=button], .skill-card-v2, .proj-card-v2, .highlight-card-v2, .cyber-glass"));
        /* float parallax for hero chips */
        const nx = e.clientX / window.innerWidth - 0.5, ny = e.clientY / window.innerHeight - 0.5;
        document.querySelectorAll(".satellite-chip").forEach((c, i) => {
          const depth = (i % 2 ? -1 : 1) * (14 + i * 6);
          c.style.translate = `${(nx * depth).toFixed(1)}px ${(ny * depth).toFixed(1)}px`;
        });
      };
      const onOut = (e) => { if (!e.relatedTarget) dot.classList.remove("on"); };
      document.addEventListener("pointermove", onMove, { passive: true });
      document.addEventListener("pointerout", onOut);
      cleanups.push(() => { document.removeEventListener("pointermove", onMove); document.removeEventListener("pointerout", onOut); cancelAnimationFrame(cr); dot.remove(); });
    }
    return () => cleanups.forEach((fn) => fn());
  }, [enabled]);
}
