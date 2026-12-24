import React from "react";
import { Database, MonitorSmartphone, Rocket, ServerCog } from "lucide-react";
import { CAT_COLORS } from "../../config/defaultPortfolio";

const LAYERS = [
  { cat: "Frontend", Icon: MonitorSmartphone, title: "Client", desc: "Responsive, accessible interfaces with smooth state & routing.", color: "#3b82f6" },
  { cat: "Backend", Icon: ServerCog, title: "API & Services", desc: "REST APIs, JWT auth, RBAC, real-time events and validation.", color: "#8b5cf6" },
  { cat: "Database", Icon: Database, title: "Data", desc: "Relational & document modelling, indexing and migrations.", color: "#10b981" },
  { cat: "DevOps", Icon: Rocket, title: "Delivery", desc: "Git workflows, containers and cloud deployment.", color: "#f59e0b" },
];

const PROOF = [
  ["End-to-end ownership", "From schema and API design to UI and deployment — one developer, whole feature."],
  ["Security by default", "bcrypt, rate limiting, HttpOnly cookies, device-session limits, audit logs."],
  ["Real-time & PWA", "Socket.io events, push notifications and installable offline-ready apps."],
  ["Team-ready", "Agile/Scrum, Git/GitHub, Postman-tested APIs, readable maintainable code."],
];

export default function StackArchitecture({ skills = [] }) {
  return (
    <section className="pf-arch" id="stack" aria-labelledby="pf-arch-title">
      <div className="pf-aurora" aria-hidden="true"><i /><i /></div>
      <div className="container">
        <div className="sec-head">
          <div className="sec-tag">Full-Stack Capability</div>
          <h2 className="sec-title" id="pf-arch-title">How I build, end to end</h2>
          <p className="sec-sub">Every layer of a product — the way a request travels from the browser to the database and back.</p>
        </div>

        <div className="pf-arch-grid">
          {LAYERS.map((l, i) => {
            const items = skills.filter((s) => s.cat === l.cat).slice(0, 6);
            return (
              <div className="pf-layer pf-spot" key={l.cat} style={{ "--lc": CAT_COLORS[l.cat]?.color || l.color }}>
                <span className="pf-layer-num">0{i + 1}</span>
                <div className="pf-layer-ico" aria-hidden="true"><l.Icon size={22} /></div>
                <h3>{l.title}</h3>
                <p>{l.desc}</p>
                <ul>{items.map((s) => <li key={s.name}>{s.name}</li>)}</ul>
              </div>
            );
          })}
        </div>

        <div className="pf-flow" aria-hidden="true" />
        <div className="pf-flow-labels" aria-hidden="true">
          <span>request →</span><span>auth &amp; validate</span><span>query</span><span>← response</span>
        </div>

        <div className="pf-proof">
          {PROOF.map(([t, d]) => (
            <div className="pf-reveal" key={t}><strong>{t}</strong>{d}</div>
          ))}
        </div>
      </div>
    </section>
  );
}
