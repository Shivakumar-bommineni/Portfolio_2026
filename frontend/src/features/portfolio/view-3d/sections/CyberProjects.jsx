import React, { useState } from "react";
import { motion } from "framer-motion";
import ProjectWheel from "../../shared/project-wheel/ProjectWheel";
import { openProject } from "../../shared/project-wheel/openProject";

const companyOf = (p) => p.company || "OTHER";

export default function CyberProjects({ projects }) {
  const [activeFilter, setActiveFilter] = useState("ALL");
  const allProjects = projects || [];
  const filterCategories = ["ALL", ...new Set(allProjects.map(companyOf))];
  const filtered = allProjects.filter((p) => activeFilter === "ALL" || companyOf(p) === activeFilter);

  return (
    <>
      <ProjectWheel
        cyber
        id="cyber-projects"
        projects={allProjects}
        header={(
      <div style={{ textAlign: "center", marginBottom: 0 }}>
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
          style={{
            fontFamily: "'JetBrains Mono', monospace",
            fontSize: "clamp(0.72rem, 1.8vw, 0.82rem)",
            letterSpacing: "3px",
            color: "#3b82f6",
            marginBottom: "8px",
            fontWeight: 700,
          }}
        >
          PORTFOLIO
        </motion.div>
        <motion.h2
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6, delay: 0.1 }}
          style={{
            fontSize: "clamp(2rem, 4.5vw, 3.6rem)",
            fontWeight: 900,
            color: "#ffffff",
            letterSpacing: "1px",
            textTransform: "uppercase",
          }}
        >
          PROJECTS<span style={{ color: "#3b82f6" }}>.</span>
        </motion.h2>
        <motion.p
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6, delay: 0.2 }}
          style={{
            color: "#94a3b8",
            fontSize: "clamp(0.88rem, 2vw, 0.98rem)",
            maxWidth: "540px",
            margin: "10px auto 0",
            lineHeight: 1.6,
          }}
        >
          Scroll to turn the cards. Learning, HR and recruitment platforms, and the projects before them.
        </motion.p>
      </div>
        )}
      />
      <section
        style={{
          padding: "0 clamp(24px, 5.5vw, 64px) clamp(50px, 7vw, 90px)",
          maxWidth: "1200px",
          margin: "0 auto",
          position: "relative",
        }}
      >
      {/* Grid of All Projects */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: "20px",
          flexWrap: "wrap",
          gap: "12px",
        }}
      >
        <div
          style={{
            fontFamily: "'JetBrains Mono', monospace",
            fontSize: "clamp(0.75rem, 2vw, 0.85rem)",
            color: "#ffffff",
            fontWeight: 700,
          }}
        >
          // ALL SYSTEMS ({allProjects.length})
        </div>

        {/* Filter Badges */}
        <div className="cy-filters" style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
          {filterCategories.map((cat) => (
            <button
              key={cat}
              onClick={() => setActiveFilter(cat)}
              style={{
                background:
                  activeFilter === cat
                    ? "rgba(59, 130, 246, 0.2)"
                    : "rgba(255, 255, 255, 0.04)",
                border:
                  activeFilter === cat
                    ? "1px solid #3b82f6"
                    : "1px solid rgba(255, 255, 255, 0.1)",
                color: activeFilter === cat ? "#60a5fa" : "#94a3b8",
                padding: "5px 12px",
                borderRadius: "999px",
                fontSize: "0.7rem",
                fontFamily: "'JetBrains Mono', monospace",
                fontWeight: 700,
                cursor: "pointer",
              }}
            >
              [ {cat} ]
            </button>
          ))}
        </div>
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(clamp(280px, 45vw, 360px), 1fr))",
          gap: "clamp(16px, 3vw, 24px)",
        }}
      >
        {filtered.map((p, idx) => (
          <motion.div
            key={idx}
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.4, delay: idx * 0.08 }}
            className="cyber-glass-red cyber-corner-box cyber-3d-card"
            style={{
              borderRadius: "14px",
              padding: "clamp(18px, 3vw, 24px)",
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
              cursor: "pointer",
            }}
            onClick={() => openProject(p.title)}
          >
            <div>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  marginBottom: "12px",
                }}
              >
                <span
                  style={{
                    fontFamily: "'JetBrains Mono', monospace",
                    fontSize: "1.4rem",
                    fontWeight: 900,
                    color: "rgba(59, 130, 246, 0.8)",
                  }}
                >
                  {p.num || `0${idx + 1}`}
                </span>
                <span
                  style={{
                    fontFamily: "'JetBrains Mono', monospace",
                    fontSize: "0.65rem",
                    color: "#10b981",
                  }}
                >
                  {companyOf(p)}
                </span>
              </div>

              <h4
                style={{
                  fontSize: "1.05rem",
                  fontWeight: 700,
                  color: "#ffffff",
                  marginBottom: "8px",
                }}
              >
                {p.title}
              </h4>

              <p
                style={{
                  fontSize: "0.82rem",
                  color: "#94a3b8",
                  lineHeight: 1.55,
                  marginBottom: "16px",
                }}
              >
                {p.desc}
              </p>
            </div>

            <div>
              <div
                style={{
                  display: "flex",
                  flexWrap: "wrap",
                  gap: "4px",
                  marginBottom: "14px",
                }}
              >
                {p.tags?.slice(0, 3).map((t) => (
                  <span
                    key={t}
                    style={{
                      background: "rgba(59, 130, 246, 0.08)",
                      color: "#93c5fd",
                      padding: "2px 6px",
                      borderRadius: "4px",
                      fontSize: "0.68rem",
                      fontFamily: "'JetBrains Mono', monospace",
                    }}
                  >
                    #{t}
                  </span>
                ))}
              </div>

              <div
                style={{
                  fontSize: "0.72rem",
                  color: "#3b82f6",
                  fontFamily: "'JetBrains Mono', monospace",
                  fontWeight: 700,
                }}
              >
                SHOW THE FULL CARD ↑
              </div>
            </div>
          </motion.div>
        ))}
      </div>
      </section>
    </>
  );
}
