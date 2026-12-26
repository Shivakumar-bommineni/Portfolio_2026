import React, { useState } from "react";
import useReveal from "../components/useReveal";

/** What can be hired, as panels that fold open. */
export default function Services3D({ scrollTo }) {
  const ref = useReveal();
  const [open, setOpen] = useState(0);

  const services = [
    {
      num: "01",
      title: "Full-Stack Web Applications",
      timeline: "2-4 WEEKS",
      price: "$1,500+",
      desc: "End-to-end production web applications using React.js, Next.js, Node.js, and PostgreSQL. Includes responsive UI, REST/GraphQL APIs, secure authentication, and cloud deployment.",
      features: [
        "Custom React / Next.js Architecture",
        "Robust Node.js & Express REST APIs",
        "PostgreSQL / MongoDB Schemas",
        "CI/CD Cloud Deployment",
      ],
    },
    {
      num: "02",
      title: "AI-Powered Apps & Automation",
      timeline: "3-5 WEEKS",
      price: "$2,000+",
      desc: "Integrate LLMs, AI agents, document processing pipelines, intelligent search, and autonomous business workflows tailored to your product.",
      features: [
        "LLM & OpenAI/Gemini API Integration",
        "Vector Search & Retrieval Pipelines",
        "Autonomous Task Automations",
        "Interactive Chat Assistants",
      ],
    },
    {
      num: "03",
      title: "Backend APIs & Database Architecture",
      timeline: "1-2 WEEKS",
      price: "$800+",
      desc: "High-throughput, clean REST/WebSocket backends engineered for speed, reliability, connection pooling, and resilient transaction handling.",
      features: [
        "RESTful API & WebSocket Architecture",
        "Database Indexing & Query Optimization",
        "Rate Limiting & Defensive Middleware",
        "Comprehensive API Documentation",
      ],
    },
    {
      num: "04",
      title: "Business Websites & Landing Pages",
      timeline: "1 WEEK",
      price: "$600+",
      desc: "Blazing fast, SEO-optimized business websites and PWAs designed to convert visitors with animations, responsiveness, and clean branding.",
      features: [
        "Lighthouse 95+ Performance Scores",
        "Mobile-First Responsive Layouts",
        "Interactive Contact Forms & Mailers",
        "SEO Meta & Social Sharing Cards",
      ],
    },
    {
      num: "05",
      title: "Enterprise Security & Auth Systems",
      timeline: "2-3 WEEKS",
      price: "$1,200+",
      desc: "Hardened authentication architectures with multi-device session limits (MDM), JWT refresh rotation, RBAC privilege gates, and attack mitigation.",
      features: [
        "JWT + Refresh Token Cookie Rotation",
        "Multi-Device Session MDM (Max 3 Devices)",
        "Role-Based Access Control (RBAC)",
        "Account Lockout & Brute-Force Shield",
      ],
    },
  ];

  return (
    <section id="cyber-services" className="v3-sec v3-services" ref={ref}>
      <h2 className="v3-title" data-rise>Services</h2>
      <p className="v3-lead" data-rise>Clear scope, timeline and starting price for each kind of work.</p>
      <ul>
        {services.map((s, i) => (
          <li key={s.num} className={open === i ? "v3-panel open" : "v3-panel"} data-rise>
            <button type="button" aria-expanded={open === i} onClick={() => setOpen(open === i ? -1 : i)}>
              <b>{s.title}</b><span>{s.timeline.toLowerCase()}</span><strong>{s.price}</strong>
            </button>
            <div className="v3-fold">
              <div>
                <p>{s.desc}</p>
                <ul className="v3-points">{s.features.map((f) => <li key={f}>{f}</li>)}</ul>
                <button type="button" className="v3-btn is-warm" tabIndex={open === i ? 0 : -1} onClick={() => scrollTo("cyber-contact")}>Discuss this</button>
              </div>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
