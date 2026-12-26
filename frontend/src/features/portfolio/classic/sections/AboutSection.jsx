import React from "react";
import { BriefcaseBusiness, Code2, Database, GraduationCap, MapPin, MonitorSmartphone, Server, ShieldCheck } from "lucide-react";
import IdBadge from "../../shared/id-badge/IdBadge";
import { isCurrent } from "../../config/experienceTime";
import "../styles/About.css";

/* The strengths keep the emoji chosen in the editor as their key; the known ones are drawn as icons. */
const ICONS = { "⚡": [Server, "#3b82f6"], "🎨": [MonitorSmartphone, "#8b5cf6"], "🔐": [ShieldCheck, "#22a559"], "🗃️": [Database, "#0ea5a4"] };
const MORE = ["#3b82f6", "#8b5cf6", "#22a559", "#0ea5a4"];

export default function AboutSection({ about = {}, hero, skills, contact, experience = [] }) {
  const job = experience.find(isCurrent);
  const city = job?.location?.split(/[,·]/)[0].trim();
  const facts = [
    [MapPin, "Location", `${city ? `${city}, ` : ""}India · Remote ready`],
    [BriefcaseBusiness, "Status", hero?.eyebrow],
    [Code2, "Focus", "Full stack web development"],
    [GraduationCap, "Learning now", "System design, TypeScript"],
  ];

  return (
    <section className="section ab" id="about">
      <div className="container"><div className="ab-grid">
        <div className="ab-copy">
          <div className="sec-head">
            <h2 className="sec-title">Who am I?</h2>
            <p className="sec-sub">A full stack developer who cares about code quality, performance, and user experience.</p>
          </div>
          <div className="ab-text">{(about.paragraphs || []).map((p, i) => <p key={i}>{p}</p>)}</div>
        </div>

        <div className="ab-badge">
          <div className="ab-glow" aria-hidden="true"><i /><i /><i /></div>
          <IdBadge hero={hero} skills={skills} contact={contact} variant="classic" />
        </div>

        <div className="ab-more">
          <dl className="ab-facts pf-reveal">
            {facts.filter(([, , value]) => value).map(([Icon, label, value]) => (
              <div key={label}><Icon size={20} aria-hidden="true" /><dt>{label}</dt><dd>{value}</dd></div>
            ))}
          </dl>
          <ul className="ab-cards">
            {(about.highlights || []).map((h, i) => {
              const [Icon, color] = ICONS[h.icon] || [null, MORE[i % MORE.length]];
              return (
                <li key={h.title} className="pf-reveal pf-spot" style={{ "--c": color }}>
                  <span className="ab-icon">{Icon ? <Icon size={23} aria-hidden="true" /> : h.icon}</span>
                  <h3>{h.title}</h3>
                  <p>{h.desc}</p>
                </li>
              );
            })}
          </ul>
        </div>
      </div></div>
    </section>
  );
}
