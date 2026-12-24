import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Check, Lock } from "lucide-react";
import useMediaQuery from "@/hooks/useMediaQuery";
import { GithubIcon, ExternalIcon } from "../PortfolioIcons";
import { OPEN_PROJECT, projectColor, shortName } from "./openProject";
import { projectIcon } from "./projectIcon";
import "./ProjectWheel.css";

const PIN = "(min-width: 1000px) and (min-height: 600px) and (prefers-reduced-motion: no-preference)";
const STEP = 0.6; // screens of scroll per card
const isUrl = (u) => /^https?:\/\//.test(u || "");
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

function ProjectCard({ p, i, count, active, reachable }) {
  const Icon = projectIcon(p.title);
  const points = (p.points || []).filter((x) => x && x.trim());
  const tab = reachable ? undefined : -1;
  return (
    <article className={`pw-card${active ? " is-active" : ""}`} aria-label={p.title}>
      <span className="pw-beam" aria-hidden="true" />
      <div className="pw-top">
        <span className="pw-icon is-big"><Icon size={26} aria-hidden="true" /></span>
        {p.company && <span className="pw-company">{p.company}</span>}
        <span className="pw-num" aria-hidden="true">{String(i + 1).padStart(2, "0")}<small>/{String(count).padStart(2, "0")}</small></span>
      </div>
      <div className={`pw-body${points.length ? "" : " is-single"}`}>
        <div>
          <h3>{p.title}</h3>
          <p>{p.desc}</p>
        </div>
        {points.length > 0 && (
          <ul>{points.map((x, k) => <li key={x} style={{ "--k": k }}><Check size={15} aria-hidden="true" /><span>{x}</span></li>)}</ul>
        )}
      </div>
      <div className="pw-tags">{p.tags?.map((t, k) => <span key={t} style={{ "--k": k }}>{t}</span>)}</div>
      <div className="pw-foot">
        {isUrl(p.github) && <a href={p.github} target="_blank" rel="noreferrer" tabIndex={tab}><GithubIcon /> Code</a>}
        {isUrl(p.live) && <a href={p.live} target="_blank" rel="noreferrer" tabIndex={tab}><ExternalIcon /> Live site</a>}
        {!isUrl(p.github) && !isUrl(p.live) && <span><Lock size={14} aria-hidden="true" /> Company project, code is private</span>}
      </div>
    </article>
  );
}

/**
 * Project cards on a turning wheel. Wide screens: the section stays in place and scrolling turns the cards.
 * Phones, tablets, short windows and reduced motion: swipe sideways (also with the arrows and names).
 * Each card gets --d, its distance from the middle; ProjectWheel.css turns that into the 3D position.
 */
export default function ProjectWheel({ id, projects = [], header, cyber = false }) {
  const pinned = useMediaQuery(PIN);
  const [active, setActive] = useState(0);
  const sectionRef = useRef(null);
  const trackRef = useRef(null);
  const tabsRef = useRef(null);
  const count = projects.length;

  useEffect(() => {
    const section = sectionRef.current;
    const track = trackRef.current;
    if (!section || !track || !count) return undefined;
    const slides = [...track.children];
    let raf = 0;
    let shown = null;

    const target = () => {
      if (pinned) {
        const range = section.offsetHeight - window.innerHeight;
        return clamp(-section.getBoundingClientRect().top / Math.max(1, range), 0, 1) * (count - 1);
      }
      const step = count > 1 ? slides[1].offsetLeft - slides[0].offsetLeft : 1;
      return clamp(track.scrollLeft / Math.max(1, step), 0, count - 1);
    };
    const paint = () => {
      raf = 0;
      const to = target();
      // pinned: follow the scroll a little behind, so a mouse wheel click turns the cards smoothly
      const next = shown === null || !pinned ? to : shown + (to - shown) * 0.16;
      shown = Math.abs(to - next) < 0.002 ? to : next;
      slides.forEach((el, i) => {
        const d = i - shown;
        el.style.setProperty("--d", d.toFixed(4));
        el.style.setProperty("--a", Math.min(Math.abs(d), 3).toFixed(4));
        el.style.zIndex = String(50 - Math.round(Math.abs(d) * 10));
        el.style.visibility = pinned && Math.abs(d) > 2.4 ? "hidden" : "";
      });
      section.style.setProperty("--p", count > 1 ? (shown / (count - 1)).toFixed(4) : "1");
      setActive(Math.round(shown));
      if (shown !== to) raf = requestAnimationFrame(paint);
    };
    const ask = () => { if (!raf) raf = requestAnimationFrame(paint); };
    paint();
    window.addEventListener("resize", ask);
    const from = pinned ? window : track;
    from.addEventListener("scroll", ask, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", ask);
      from.removeEventListener("scroll", ask);
      slides.forEach((el) => { el.style.visibility = ""; });
    };
  }, [pinned, count]);

  const go = useCallback((i, fromFar) => {
    const section = sectionRef.current;
    const track = trackRef.current;
    if (!section || !track) return;
    const k = clamp(i, 0, count - 1);
    const behavior = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";
    if (pinned) {
      const range = section.offsetHeight - window.innerHeight;
      const top = section.getBoundingClientRect().top + window.scrollY;
      window.scrollTo({ top: top + (count > 1 ? (k / (count - 1)) * range : 0), behavior });
      return;
    }
    // scrollTo on the track, not scrollIntoView: that would also move the page up and down
    track.scrollTo({ left: track.children[k].offsetLeft - track.children[0].offsetLeft, behavior: fromFar ? "auto" : behavior });
    if (fromFar) track.scrollIntoView({ behavior, block: "start" });
  }, [pinned, count]);

  useEffect(() => {
    const open = (e) => {
      const i = projects.findIndex((p) => p.title === e.detail);
      if (i >= 0) go(i, true);
    };
    window.addEventListener(OPEN_PROJECT, open);
    return () => window.removeEventListener(OPEN_PROJECT, open);
  }, [projects, go]);

  // keep the name of the current project in view when the row of names scrolls
  useEffect(() => {
    const row = tabsRef.current;
    const btn = row?.children[active];
    if (btn) row.scrollTo({ left: btn.offsetLeft - (row.clientWidth - btn.offsetWidth) / 2, behavior: "smooth" });
  }, [active]);

  if (!count) return null;
  return (
    <section
      id={id}
      ref={sectionRef}
      className={`pw${pinned ? " is-pinned" : ""}${cyber ? " is-cyber" : ""}`}
      style={pinned ? { height: `${100 + (count - 1) * STEP * 100}vh` } : undefined}
    >
      <div className="pw-stage">
        <div className="pw-head">{header}</div>
        <div className="pw-track" ref={trackRef}>
          {projects.map((p, i) => (
            <div className="pw-slide" key={`${p.title}-${i}`} style={{ "--c": projectColor(i) }} onClick={i === active ? undefined : () => go(i)}>
              <ProjectCard p={p} i={i} count={count} active={i === active} reachable={!pinned || i === active} />
            </div>
          ))}
        </div>
        {count > 1 && (
          <div className="pw-nav">
            <button type="button" className="pw-arrow" onClick={() => go(active - 1)} disabled={active === 0} aria-label="Previous project"><ArrowLeft size={18} /></button>
            <div className="pw-names" ref={tabsRef} role="group" aria-label="Projects">
              {projects.map((p, i) => (
                <button type="button" key={`${p.title}-${i}`} style={{ "--c": projectColor(i) }} aria-current={i === active ? "true" : undefined} onClick={() => go(i)}>{shortName(p.title)}</button>
              ))}
            </div>
            <button type="button" className="pw-arrow" onClick={() => go(active + 1)} disabled={active === count - 1} aria-label="Next project"><ArrowRight size={18} /></button>
          </div>
        )}
        <div className="pw-progress" aria-hidden="true"><i /></div>
      </div>
    </section>
  );
}
