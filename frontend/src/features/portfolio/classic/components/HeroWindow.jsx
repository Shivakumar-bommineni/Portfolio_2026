import React, { useEffect, useRef, useState } from "react";
import { ArrowRight, Check } from "lucide-react";
import TechLogo, { hasLogo } from "../../shared/skills/TechLogo";
import { projectIcon } from "../../shared/project-wheel/projectIcon";
import { openProject, projectColor, shortName } from "../../shared/project-wheel/openProject";
import ProjectSketch from "./ProjectSketch";

/**
 * App window in the hero that goes through the current projects. The line under the active tab is the timer:
 * when its CSS animation ends the next project opens. It waits while hovered, focused or off screen, and
 * stops for good once the visitor picks a project.
 */
export default function HeroWindow({ hero, projects, label }) {
  const root = useRef(null);
  const [at, setAt] = useState(0);
  const [auto, setAuto] = useState(true);
  const [visible, setVisible] = useState(true);
  const count = projects.length;
  const i = at % count;
  const p = projects[i];

  useEffect(() => {
    if (!("IntersectionObserver" in window)) return undefined;
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { threshold: 0.3 });
    io.observe(root.current);
    return () => io.disconnect();
  }, []);

  const facts = (p.points?.length ? p.points : [p.desc]).filter(Boolean).slice(0, 2);

  return (
    <div ref={root} className={`hw${auto ? " is-auto" : ""}${visible ? "" : " is-waiting"}`} style={{ "--c": projectColor(p.index) }}>
      <i className="hw-back" aria-hidden="true" /><i className="hw-back" aria-hidden="true" />
      <div className="hw-app">
        <div className="hw-bar">
          {hero.avatarUrl
            ? <img src={hero.avatarUrl} alt="" />
            : <span className="sb-mark"><span className="sb-mark-text">{hero.avatarText || "SB"}</span></span>}
          <strong>{label}</strong>
          <span className="hw-count">{i + 1} of {count}</span>
        </div>

        <div className="hw-tabs" role="group" aria-label="Choose a project">
          {projects.map((x, k) => {
            const Icon = projectIcon(x.title);
            return (
              <button type="button" key={x.title} aria-pressed={k === i} style={{ "--c": projectColor(x.index) }} onClick={() => { setAt(k); setAuto(false); }}>
                <Icon size={17} aria-hidden="true" /><span>{shortName(x.title)}</span>
                {k === i && count > 1 && <i key={at} aria-hidden="true" onAnimationEnd={() => auto && setAt((n) => n + 1)} />}
              </button>
            );
          })}
        </div>

        <div className="hw-page" key={p.title}>
          <ProjectSketch title={p.title} />
          <h2>{p.title}</h2>
          <ul>{facts.map((f) => <li key={f}><Check size={16} aria-hidden="true" />{f}</li>)}</ul>
          <div className="hw-foot">
            <div className="hw-tech">{(p.tags || []).filter(hasLogo).slice(0, 4).map((t) => <span key={t} title={t}><TechLogo skill={{ name: t }} size={20} /><b className="hw-sr">{t}</b></span>)}</div>
            <button type="button" className="hw-open" onClick={() => openProject(p.title)}>View project<ArrowRight size={16} aria-hidden="true" /></button>
          </div>
        </div>
      </div>
    </div>
  );
}
