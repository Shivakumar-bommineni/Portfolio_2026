import React from "react";
import { MailIcon, GithubIcon, LinkedInIcon } from "../../shared/PortfolioIcons";
import ResumeDownloadButton from "../../shared/ResumeDownloadButton";

/** "At a glance" card aimed at recruiters / hiring managers — everything they need in 10 seconds. */
export default function RecruiterSnapshot({ hero, skills = [], experience = [], projects = [], contact = {} }) {
  const current = experience[0];
  const core = skills.filter((s) => s.level === "Expert" || s.level === "Advanced").slice(0, 9);
  const location = current?.location?.split("·")[0]?.trim() || "India";
  const mailto = contact.email ? `mailto:${contact.email}?subject=${encodeURIComponent("Opportunity for Full Stack Developer role")}` : null;

  return (
    <section className="pf-snap" id="snapshot" aria-labelledby="pf-snap-title">
      <div className="pf-aurora" aria-hidden="true"><i /><i /></div>
      <div className="container">
        <div className="pf-snap-card pf-reveal">
          <div>
            <span className="pf-snap-eyebrow">⚡ Hiring snapshot</span>
            <h2 id="pf-snap-title">{hero.title} who ships complete products — UI to database to deploy.</h2>
            <p className="pf-snap-sub">
              {hero.bio}
            </p>
            <div className="pf-facts">
              <div className="pf-fact"><small>Currently</small><strong>{current ? `${current.role} · ${current.company}` : hero.title}</strong></div>
              <div className="pf-fact"><small>Location</small><strong>{location} · Remote / Hybrid</strong></div>
              <div className="pf-fact"><small>Open to</small><strong>Full-time · Engineering Roles</strong></div>
              <div className="pf-fact"><small>Status</small><strong>{hero.eyebrow || "Available to Work"}</strong></div>
            </div>
            <div className="pf-snap-ctas">
              {mailto && (
                <a className="pf-btn primary" href={mailto}><MailIcon /> Hire me</a>
              )}
              <ResumeDownloadButton className="pf-btn" style={{ cursor: "pointer", fontFamily: "inherit" }}>Resume (PDF)</ResumeDownloadButton>
              {contact.linkedin && (
                <a className="pf-btn" href={contact.linkedin} target="_blank" rel="noreferrer"><LinkedInIcon /> LinkedIn</a>
              )}
              {contact.github && (
                <a className="pf-btn" href={contact.github} target="_blank" rel="noreferrer"><GithubIcon /> GitHub</a>
              )}
            </div>
          </div>

          <div className="pf-snap-right">
            <div className="pf-metrics">
              <div className="pf-metric"><b data-count="3" data-suffix="+">0</b><span>Years building web apps</span></div>
              <div className="pf-metric"><b data-count={experience.length || 4} data-suffix="">0</b><span>Teams &amp; companies</span></div>
              <div className="pf-metric"><b data-count={projects.length || 3} data-suffix="+">0</b><span>Production projects</span></div>
              <div className="pf-metric"><b data-count={skills.length || 15} data-suffix="+">0</b><span>Technologies used</span></div>
            </div>
            <div className="pf-focus-box">
              <small>Engineering Focus</small>
              <div className="pf-focus-items">
                <span>Enterprise LMS · HRIS · ATS</span>
                <span>RBAC &amp; JWT Security</span>
                <span>REST APIs &amp; Real-time UIs</span>
              </div>
            </div>
          </div>

          <div className="pf-stack-row">
            <small>Core stack</small>
            {core.map((s) => <span className="pf-tag" key={s.name}>{s.name}</span>)}
          </div>
        </div>
      </div>
    </section>
  );
}
