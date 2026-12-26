import React, { useEffect, useMemo, useRef, useState } from "react";
import { extraTech, projectsUsing } from "../../shared/skills/skillUse";
import { openProject, shortName } from "../../shared/project-wheel/openProject";
import useReveal from "../components/useReveal";

const TONES = { Frontend: "#8fc0ff", Backend: "#ffb37a", Database: "#6fe0b7", DevOps: "#d3b4ff" };
const tone = (cat) => TONES[cat] || "#f3f7ff";

/** The skills as a globe to turn by dragging. Picking one shows where it was used. */
export default function Skills3D({ skills = [], projects = [] }) {
  const ref = useReveal();
  const globe = useRef(null);
  const spin = useRef({ x: -0.25, y: 0, vx: 0, vy: 0.0035, down: null, moved: 0, hold: false });
  const [cat, setCat] = useState("");
  const [picked, setPicked] = useState(null);
  const all = useMemo(() => [...skills, ...extraTech(skills, projects).map((t) => ({ name: t.name, cat: "Also used now" }))], [skills, projects]);
  const cats = [...new Set(all.map((s) => s.cat).filter(Boolean))];
  // until one is picked: the skill of this kind used in the most projects
  const best = useMemo(() => {
    const inCat = all.filter((s) => !cat || s.cat === cat);
    const uses = new Map(inCat.map((s) => [s, projectsUsing(s, projects).length]));
    return inCat.reduce((top, s) => (!top || uses.get(s) > uses.get(top) ? s : top), null);
  }, [all, cat, projects]);
  const skill = picked || best;
  const used = skill ? projectsUsing(skill, projects) : [];

  useEffect(() => {
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let frame = 0, visible = true;
    const seen = new IntersectionObserver(([e]) => { visible = e.isIntersecting; });
    seen.observe(globe.current);
    // evenly spread points on a ball
    const points = all.map((_, i) => {
      const h = 1 - ((i + 0.5) / all.length) * 2;
      const r = Math.sqrt(1 - h * h);
      return [Math.cos(i * 2.399963) * r, h, Math.sin(i * 2.399963) * r];
    });
    const draw = () => {
      frame = requestAnimationFrame(draw);
      if (!visible) return;
      const s = spin.current;
      if (!s.down && !s.hold) {
        s.y += calm ? s.vy - 0.0035 : s.vy;
        s.x += s.vx;
        s.vx *= 0.93;
        s.vy += (0.0035 - s.vy) * 0.03;
      }
      const radius = globe.current.clientWidth * (globe.current.clientWidth > 420 ? 0.45 : 0.4);
      [...globe.current.children].forEach((el, i) => {
        const [x, y, z] = points[i] || [0, 0, 0];
        const x1 = x * Math.cos(s.y) + z * Math.sin(s.y);
        const z1 = z * Math.cos(s.y) - x * Math.sin(s.y);
        const y1 = y * Math.cos(s.x) - z1 * Math.sin(s.x);
        const z2 = z1 * Math.cos(s.x) + y * Math.sin(s.x);
        const depth = (z2 + 1) / 2;
        el.style.transform = `translate(-50%, -50%) translate3d(${x1 * radius}px, ${y1 * radius}px, 0) scale(${0.68 + depth * 0.5})`;
        el.style.setProperty("--depth", String(0.55 + depth * 0.45));
        el.style.zIndex = String(Math.round(depth * 100));
      });
    };
    draw();
    return () => { cancelAnimationFrame(frame); seen.disconnect(); };
  }, [all]);

  const move = (e) => {
    const s = spin.current;
    if (!s.down) return;
    const dx = e.clientX - s.down.x, dy = e.clientY - s.down.y;
    s.moved += Math.abs(dx) + Math.abs(dy);
    s.y += dx * 0.006; s.x -= dy * 0.006;
    s.vy = dx * 0.0012; s.vx = -dy * 0.0012;
    s.down = { x: e.clientX, y: e.clientY };
  };
  const release = () => { spin.current.down = null; };

  return (
    <section id="cyber-skills" className="v3-sec v3-skills" ref={ref}>
      <h2 className="v3-title" data-rise>Skills</h2>
      <div className="v3-chips" role="group" aria-label="Kind of skill" data-rise>
        {["", ...cats].map((c) => (
          <button key={c || "all"} type="button" aria-pressed={cat === c} style={{ "--tone": tone(c) }} onClick={() => { setCat(c); setPicked(null); }}>{c || "All"}</button>
        ))}
      </div>
      <div className="v3-skills-grid">
        <div className="v3-globe" ref={globe}
          onPointerDown={(e) => { spin.current.down = { x: e.clientX, y: e.clientY }; spin.current.moved = 0; }}
          onPointerMove={move} onPointerUp={release} onPointerLeave={() => { release(); spin.current.hold = false; }}
          onPointerEnter={(e) => { if (e.pointerType === "mouse") spin.current.hold = false; }}
          onFocus={() => { spin.current.hold = true; }} onBlur={() => { spin.current.hold = false; }}>
          {all.map((s) => (
            <button key={s.name} type="button" className={`${skill?.name === s.name ? "on" : ""}${cat && s.cat !== cat ? " off" : ""}`} style={{ "--tone": tone(s.cat) }}
              aria-pressed={skill?.name === s.name} onClick={() => { if (spin.current.moved < 8) setPicked(s); }}>
              {s.name}
            </button>
          ))}
        </div>
        {skill && (
          <div className="v3-panel v3-skill" key={skill.name} style={{ "--tone": tone(skill.cat) }} aria-live="polite">
            <h3>{skill.name}</h3>
            <p>{[skill.cat, skill.level].filter(Boolean).join(", ")}</p>
            {used.length > 0 ? (
              <>
                <p>Used in these projects:</p>
                <ul>{used.map((p) => <li key={p.title}><button type="button" onClick={() => openProject(p.title)}>{shortName(p.title)}</button></li>)}</ul>
              </>
            ) : <p>Part of my everyday toolkit.</p>}
          </div>
        )}
      </div>
    </section>
  );
}
