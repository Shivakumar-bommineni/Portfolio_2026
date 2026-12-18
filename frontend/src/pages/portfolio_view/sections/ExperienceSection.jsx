import React, { useEffect, useRef } from "react";
import { SectionHeader } from "../../../components/ui";
import { TimelineFlowRail, EdgeBeam } from "../../../components/animations";

const TL_CSS = `
.tl-fill { position: absolute; left: 20px; top: 20px; width: 3px; height: 0; border-radius: 99px; z-index: 1; pointer-events: none;
  background: linear-gradient(180deg, var(--primary), var(--accent, #a78bfa)); box-shadow: 0 0 14px color-mix(in srgb, var(--primary) 70%, transparent); }
.tl-fill::after { content: ""; position: absolute; left: 50%; bottom: -5px; width: 11px; height: 11px; margin-left: -5.5px; border-radius: 50%;
  background: #fff; box-shadow: 0 0 0 3px var(--primary), 0 0 18px var(--primary); }
.tl-stage .timeline-item .edge-beam-card { opacity: .32; transform: translateX(34px) scale(.97); filter: blur(3px) saturate(.6);
  transition: opacity .7s ease, transform .8s cubic-bezier(.16,1,.3,1), filter .7s ease, box-shadow .5s ease; }
.tl-stage .timeline-item .timeline-node { transform: scale(.7); filter: grayscale(1) brightness(.8); transition: transform .6s cubic-bezier(.34,1.56,.64,1), filter .5s ease; }
.tl-stage .timeline-item.tl-on .edge-beam-card { opacity: 1; transform: none; filter: none; }
.tl-stage .timeline-item.tl-on .timeline-node { transform: scale(1); filter: none; }
.tl-stage .timeline-item.tl-now .edge-beam-card { box-shadow: 0 18px 40px -18px color-mix(in srgb, var(--primary) 55%, transparent); border-color: color-mix(in srgb, var(--primary) 45%, var(--border)) !important; }
.tl-stage .timeline-item.tl-now .timeline-node { transform: scale(1.14); }
.tl-stage .timeline-item:not(.tl-on) .timeline-node-ring { display: none; }
.tl-stage .timeline-item .edge-beam-card li { transition: opacity .5s ease, transform .6s cubic-bezier(.16,1,.3,1); opacity: 0; transform: translateX(14px); }
.tl-stage .timeline-item.tl-on .edge-beam-card li { opacity: 1; transform: none; }
.tl-stage .timeline-item.tl-on li:nth-child(2) { transition-delay: .12s; } .tl-stage .timeline-item.tl-on li:nth-child(3) { transition-delay: .24s; }
.tl-stage .timeline-item.tl-on li:nth-child(n+4) { transition-delay: .36s; }
.tl-stage .timeline-flow-beam { display: none; }
@media (prefers-reduced-motion: reduce) { .tl-stage .timeline-item .edge-beam-card, .tl-stage .timeline-item .timeline-node, .tl-stage .timeline-item li { opacity: 1 !important; transform: none !important; filter: none !important; } }
`;

export default function ExperienceSection({ experience }) {
  const wrapRef = useRef(null);
  const fillRef = useRef(null);
  const count = experience?.length || 0;

  // scroll-driven stage progress: the rail fills as you scroll, each role lights up when reached
  useEffect(() => {
    const wrap = wrapRef.current, fill = fillRef.current;
    if (!wrap || !fill) return undefined;
    const items = [...wrap.querySelectorAll(".timeline-item")];
    let raf = 0;
    const update = () => {
      raf = 0;
      const line = window.innerHeight * 0.6;
      const r = wrap.getBoundingClientRect();
      const h = Math.max(0, Math.min(r.height - 40, line - r.top - 20));
      fill.style.height = `${h}px`;
      let last = -1;
      items.forEach((el, i) => {
        const n = el.querySelector(".timeline-node");
        const y = n ? n.getBoundingClientRect().top + 21 : el.getBoundingClientRect().top;
        const on = y < line;
        if (on) last = i;
        if (el.classList.contains("tl-on") !== on) el.classList.toggle("tl-on", on);
      });
      items.forEach((el, i) => { const now = i === last; if (el.classList.contains("tl-now") !== now) el.classList.toggle("tl-now", now); });
    };
    const req = () => { if (!raf) raf = requestAnimationFrame(update); };
    window.addEventListener("scroll", req, { passive: true });
    window.addEventListener("resize", req);
    update();
    return () => { window.removeEventListener("scroll", req); window.removeEventListener("resize", req); cancelAnimationFrame(raf); };
  }, [count]);

  if (!experience || experience.length === 0) return null;

  return (
    <section
      className="section"
      id="experience"
      style={{ background: "var(--bg-alt)" }}
    >
      <div className="container">
        <SectionHeader
          tag="Experience"
          title="Work History"
          subtitle="My professional journey as a developer."
        />
        <div
          className="tl-stage"
          ref={wrapRef}
          style={{ maxWidth: 800, margin: "0 auto", position: "relative" }}
        >
          <style>{TL_CSS}</style>
          <TimelineFlowRail />
          <div className="tl-fill" ref={fillRef} aria-hidden="true" />
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: "1.5rem",
            }}
          >
            {experience.map((exp, i) => (
              <div
                key={i}
                className="timeline-item"
                style={{
                  display: "flex",
                  gap: "1.75rem",
                  position: "relative",
                }}
              >
                {/* dot */}
                <div
                  className="timeline-node"
                  style={{
                    width: 42,
                    height: 42,
                    flexShrink: 0,
                    borderRadius: "50%",
                    background: "var(--grad)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    zIndex: 1,
                    position: "relative",
                    boxShadow:
                      "0 0 0 4px var(--bg-alt), 0 0 0 6px var(--primary)",
                  }}
                >
                  <span
                    className="timeline-node-ring"
                    style={{ animationDelay: `${i * 0.55}s` }}
                    aria-hidden="true"
                  />
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="#fff"
                    strokeWidth="2.5"
                  >
                    <rect x="2" y="7" width="20" height="14" rx="2" />
                    <path d="M16 3H8a2 2 0 00-2 2v2h12V5a2 2 0 00-2-2z" />
                  </svg>
                </div>
                <div
                  className="edge-beam-card"
                  style={{
                    flex: 1,
                    background: "var(--surface)",
                    border: "1px solid var(--border)",
                    borderRadius: "var(--radius-lg)",
                    padding: "1.5rem",
                    borderLeft: "4px solid var(--primary)",
                    position: "relative",
                    overflow: "hidden",
                    "--beam-color": "var(--primary)",
                  }}
                >
                  <EdgeBeam />
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      flexWrap: "wrap",
                      gap: ".5rem",
                      marginBottom: "1rem",
                    }}
                  >
                    <div>
                      <div
                        style={{
                          fontFamily: "var(--font-display)",
                          fontWeight: 800,
                          fontSize: "1.1rem",
                          letterSpacing: "-0.02em",
                        }}
                      >
                        {exp.role}
                      </div>
                      <div
                        style={{
                          color: "var(--primary)",
                          fontWeight: 700,
                          fontSize: ".875rem",
                          marginTop: ".15rem",
                        }}
                      >
                        {exp.company}
                      </div>
                    </div>
                    <div style={{ textAlign: "right" }}>
                      <div
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: ".4rem",
                          background: "var(--primary-lt)",
                          color: "var(--primary)",
                          padding: ".25rem .75rem",
                          borderRadius: 100,
                          fontSize: ".73rem",
                          fontWeight: 700,
                        }}
                      >
                        {exp.startDate} – {exp.endDate}
                      </div>
                      {exp.location && (
                        <div
                          style={{
                            fontSize: ".75rem",
                            color: "var(--text-muted)",
                            marginTop: ".25rem",
                          }}
                        >
                          📍 {exp.location}
                        </div>
                      )}
                    </div>
                  </div>
                  {exp.bullets?.length > 0 && (
                    <ul
                      style={{
                        paddingLeft: "1.125rem",
                        display: "flex",
                        flexDirection: "column",
                        gap: ".5rem",
                      }}
                    >
                      {exp.bullets.map((b, j) => (
                        <li
                          key={j}
                          style={{
                            fontSize: ".875rem",
                            color: "var(--text-sec)",
                            lineHeight: 1.65,
                          }}
                        >
                          {b}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
