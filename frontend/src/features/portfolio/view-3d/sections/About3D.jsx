import React, { useEffect, useRef, useState } from "react";
import useReveal, { tilt } from "../components/useReveal";
import { isCurrent, jobYears } from "../../config/experienceTime";

function Count({ value }) {
  const ref = useRef(null);
  const [shown, setShown] = useState(0);
  useEffect(() => {
    let frame = 0;
    const seen = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      seen.disconnect();
      let start = 0;
      const step = (t) => {
        start = start || t;
        const k = Math.min(1, (t - start) / 1100);
        setShown(value * (1 - (1 - k) ** 3));
        if (k < 1) frame = requestAnimationFrame(step);
      };
      frame = requestAnimationFrame(step);
    });
    seen.observe(ref.current);
    return () => { seen.disconnect(); cancelAnimationFrame(frame); };
  }, [value]);
  return <strong ref={ref}>{Number.isInteger(value) ? Math.round(shown) : shown.toFixed(1)}</strong>;
}

export default function About3D({ about = {}, hero = {}, skills = [], experience = [], projects = [] }) {
  const ref = useReveal();
  const job = experience.find(isCurrent);
  const city = job?.location?.split(/[,·]/)[0].trim();
  const numbers = [
    [jobYears(experience) || 1, "years in full stack jobs"],
    [projects.length, "projects built"],
    [skills.length, "technologies"],
    [experience.length, "companies and training"],
  ];
  return (
    <section id="cyber-about" className="v3-sec v3-about" ref={ref}>
      <h2 className="v3-title" data-rise>About me</h2>
      <div className="v3-about-text">
        {(about.paragraphs || []).map((p, i) => <p key={i} data-rise>{p}</p>)}
        <p className="v3-facts" data-rise>
          <span>Location: {city ? `${city}, ` : ""}India, remote ready</span>
          {hero.eyebrow && <span>Status: {hero.eyebrow}</span>}
          {job && <span>Now at: {job.company}</span>}
        </p>
      </div>
      <ul className="v3-numbers">
        {numbers.map(([value, label]) => <li key={label} data-rise><Count value={value} /><span>{label}</span></li>)}
      </ul>
      <ul className="v3-strengths">
        {(about.highlights || []).map((h) => (
          <li key={h.title} data-rise>
            <div className="v3-panel v3-tilt" {...tilt}><i aria-hidden="true">{h.icon}</i><h3>{h.title}</h3><p>{h.desc}</p></div>
          </li>
        ))}
      </ul>
    </section>
  );
}
