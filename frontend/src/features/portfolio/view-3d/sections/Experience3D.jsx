import React, { useEffect, useRef } from "react";
import { durationText, isCurrent } from "../../config/experienceTime";
import { openProject, shortName } from "../../shared/project-wheel/openProject";
import useReveal, { tilt } from "../components/useReveal";

/** A road through the jobs: the line is drawn as the page scrolls, and each job swings in from its side. */
export default function Experience3D({ experience = [], projects = [] }) {
  const ref = useReveal();
  const road = useRef(null);
  useEffect(() => {
    let last = "";
    const draw = () => {
      const box = road.current.getBoundingClientRect();
      const drawn = Math.min(1, Math.max(0, (window.innerHeight * 0.7 - box.top) / box.height)).toFixed(4);
      if (drawn !== last) { last = drawn; road.current.style.setProperty("--drawn", drawn); }
    };
    draw();
    window.addEventListener("scroll", draw, { passive: true });
    return () => window.removeEventListener("scroll", draw);
  }, []);

  return (
    <section id="cyber-experience" className="v3-sec" ref={ref}>
      <h2 className="v3-title" data-rise>Experience</h2>
      <ol className="v3-road" ref={road}>
        {experience.map((job, i) => {
          const own = projects.filter((p) => p.company && job.company.toLowerCase().startsWith(p.company.toLowerCase()));
          return (
            <li key={`${job.company}${job.startDate}`} className={isCurrent(job) ? "is-now" : ""} data-rise>
              <div className="v3-panel v3-tilt" {...tilt}>
                <p className="v3-when">{job.startDate} to {job.endDate}{durationText(job) && `, ${durationText(job)}`}</p>
                <h3>{job.role}</h3>
                <p className="v3-where">{job.company}{job.location && `, ${job.location.replace(/\s·\s/g, ", ")}`}</p>
                <ul>{(job.bullets || []).map((b, n) => <li key={n}>{b}</li>)}</ul>
                {own.length > 0 && (
                  <div className="v3-own">{own.map((p) => <button key={p.title} type="button" onClick={() => openProject(p.title)}>{shortName(p.title)}</button>)}</div>
                )}
              </div>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
