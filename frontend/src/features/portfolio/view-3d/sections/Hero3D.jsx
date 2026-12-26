import React, { useEffect, useState } from "react";
import ResumeDownloadButton from "../../shared/ResumeDownloadButton";

/** The name, what the owner builds, and the ways on. The photo stands beside it (PortraitField). */
export default function Hero3D({ hero = {}, contact = {}, skills = [], scrollTo }) {
  const words = (hero.name || "").split(" ").filter(Boolean);
  const names = skills.map((s) => s.name);
  const [role, setRole] = useState(0);
  useEffect(() => {
    if (names.length < 2) return undefined;
    const timer = setInterval(() => setRole((i) => (i + 1) % names.length), 1800);
    return () => clearInterval(timer);
  }, [names.length]);

  return (
    <section id="cyber-hero" className="v3-hero">
      <div className="v3-hero-copy">
        {hero.eyebrow && <p className="v3-status"><i />{hero.eyebrow}</p>}
        <h1 className="v3-name">
          {words.map((word, w) => (
            <span key={w} className="v3-word">
              {[...word].map((letter, i) => <b key={i} style={{ "--i": w * 6 + i }}>{letter}</b>)}{" "}
            </span>
          ))}
        </h1>
        <p className="v3-role">
          {hero.title}
          {names.length > 0 && <span className="v3-ticker" aria-hidden="true"> with <em key={role}>{names[role % names.length]}</em></span>}
        </p>
        {hero.bio && <p className="v3-bio">{hero.bio}</p>}
        <div className="v3-actions">
          <button type="button" className="v3-btn is-warm" onClick={() => scrollTo("cyber-projects")}>See my projects</button>
          <button type="button" className="v3-btn" onClick={() => scrollTo("cyber-contact")}>Contact me</button>
          <ResumeDownloadButton className="v3-btn">Download resume</ResumeDownloadButton>
        </div>
        <div className="v3-links">
          {contact.github && <a href={contact.github} target="_blank" rel="noreferrer">GitHub</a>}
          {contact.linkedin && <a href={contact.linkedin} target="_blank" rel="noreferrer">LinkedIn</a>}
          {contact.email && <a href={`mailto:${contact.email}`}>Email</a>}
        </div>
      </div>
      <button type="button" className="v3-scroll" onClick={() => scrollTo("cyber-about")} aria-label="Scroll to About"><i /></button>
    </section>
  );
}
