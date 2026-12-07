import React from "react";

export default function TechMarquee({ skills = [] }) {
  if (!skills.length) return null;
  const items = [...skills, ...skills];
  return (
    <div className="pf-marquee" aria-label="Technologies I work with" role="region">
      <div className="pf-marquee-track">
        {items.map((s, i) => (
          <div className="pf-chip" key={`${s.name}-${i}`} aria-hidden={i >= skills.length}>
            <span>{s.icon}</span>
            {s.name}
          </div>
        ))}
      </div>
    </div>
  );
}
