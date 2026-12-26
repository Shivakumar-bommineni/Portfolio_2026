import React, { useEffect, useRef, useState } from "react";
import { OPEN_PROJECT, projectColor, shortName } from "../../shared/project-wheel/openProject";

const link = (url) => url && url !== "#";

function Card({ p, i }) {
  return (
    <div className={`v3-card-in v3-panel${p.points?.length ? "" : " no-points"}`} style={{ "--tone": projectColor(i) }}>
      <header>
        <b aria-hidden="true">{p.num || String(i + 1).padStart(2, "0")}</b>
        <div><h3>{p.title}</h3>{p.company && <span>{p.company}</span>}</div>
      </header>
      <p>{p.desc}</p>
      {p.points?.length > 0 && <ul className="v3-points">{p.points.map((point) => <li key={point}>{point}</li>)}</ul>}
      <ul className="v3-tags">{(p.tags || []).map((t) => <li key={t}>{t}</li>)}</ul>
      {(link(p.live) || link(p.github)) && (
        <footer>
          {link(p.live) && <a href={p.live} target="_blank" rel="noreferrer">Open live site</a>}
          {link(p.github) && <a href={p.github} target="_blank" rel="noreferrer">View code</a>}
        </footer>
      )}
    </div>
  );
}

/* A flight through the projects needs room: a wide, tall enough screen and motion allowed. Else they are a list. */
const DEEP = "(min-width: 900px) and (min-height: 620px) and (prefers-reduced-motion: no-preference)";

export default function Projects3D({ projects = [] }) {
  const section = useRef(null);
  const cards = useRef([]);
  const [deep, setDeep] = useState(() => window.matchMedia(DEEP).matches);
  const [at, setAt] = useState(0);
  const count = projects.length;

  useEffect(() => {
    const media = window.matchMedia(DEEP);
    const onChange = () => setDeep(media.matches);
    media.addEventListener("change", onChange);
    return () => media.removeEventListener("change", onChange);
  }, []);

  // The projects are a stack: scrolling sends the front one past the viewer and the next steps up. Around each
  // whole step the stack rests, so a project is nearly always seen straight and still.
  useEffect(() => {
    if (!deep) return undefined;
    let frame = 0, last = -1;
    const place = () => {
      frame = 0;
      const box = section.current.getBoundingClientRect();
      const room = box.height - window.innerHeight;
      const raw = Math.min(1, Math.max(0, -box.top / (room || 1))) * (count - 1);
      const whole = Math.floor(raw);
      const k = Math.min(1, Math.max(0, (raw - whole - 0.3) / 0.4));
      const pos = whole + k * k * (3 - 2 * k);
      // nothing to move while a card rests or the section is off screen
      if (pos === last) return;
      last = pos;
      setAt(Math.floor(pos + 0.6));
      cards.current.forEach((el, i) => {
        if (!el) return;
        const d = i - pos; // 0 in front, above 0 still behind, below 0 gone past
        el.style.transform = d > 0
          ? `translate3d(0, ${-d * 44}px, ${-d * 150}px)`
          : `translate3d(${d * window.innerWidth * 0.95}px, 0, ${-d * 90}px) rotateY(${-d * 22}deg)`;
        el.style.opacity = String(Math.min(1, d > 0 ? Math.min(1, 3 - d) : (1 + d) * 5));
        const front = Math.abs(d) < 0.5;
        el.style.zIndex = String(100 - Math.round(Math.abs(d) * 10));
        el.style.pointerEvents = front ? "auto" : "none";
        if (el.inert === front) el.inert = !front;
      });
    };
    const onScroll = () => { frame = frame || requestAnimationFrame(place); };
    place();
    window.addEventListener("scroll", onScroll, { passive: true });
    const onResize = () => { last = -1; onScroll(); };
    window.addEventListener("resize", onResize);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
      cards.current.forEach((el) => { if (el) { el.removeAttribute("style"); el.inert = false; } });
    };
  }, [deep, count]);

  const go = (i) => {
    const top = section.current.getBoundingClientRect().top + window.scrollY;
    if (!deep) { cards.current[i]?.scrollIntoView({ behavior: "smooth", block: "center" }); return; }
    const room = section.current.offsetHeight - window.innerHeight;
    window.scrollTo({ top: top + (room * i) / Math.max(1, count - 1), behavior: "smooth" });
  };
  // "Used in" buttons of the skills and experience sections
  const goRef = useRef(go);
  goRef.current = go;
  useEffect(() => {
    const open = (e) => { const i = projects.findIndex((p) => p.title === e.detail); if (i >= 0) goRef.current(i); };
    window.addEventListener(OPEN_PROJECT, open);
    return () => window.removeEventListener(OPEN_PROJECT, open);
  }, [projects]);

  return (
    <section id="cyber-projects" ref={section} className={`v3-projects${deep ? " is-deep" : ""}`} style={deep ? { height: `${100 + (count - 1) * 60}vh` } : undefined}>
      <div className="v3-stage">
        <div className="v3-projects-head">
          <h2 className="v3-title">Projects</h2>
          <nav aria-label="Projects">
            {projects.map((p, i) => <button key={p.title} type="button" className={deep && i === at ? "on" : ""} aria-current={deep && i === at ? "true" : undefined} onClick={() => go(i)}>{shortName(p.title)}</button>)}
          </nav>
        </div>
        <div className="v3-deck">
          {projects.map((p, i) => <article key={p.title} className="v3-card" ref={(el) => { cards.current[i] = el; }}><Card p={p} i={i} /></article>)}
        </div>
      </div>
    </section>
  );
}
