import React from "react";
import { ink } from '@/utils/accentTextColor';
import { SKILL_CATS, CAT_COLORS, LEVEL_PCT } from "../../config/defaultPortfolio";
import { SectionHeader, SkillCard } from "@/components/ui";

export default function SkillsSection({ skills }) {
  return (
    <section className="section" id="skills">
      <div className="container">
        <SectionHeader
          tag="Tech Stack"
          title="Skills & Tools"
          subtitle="Technologies I use to bring ideas to life, from database design to deployment."
        />
        {SKILL_CATS.map((cat) => {
          const catSkills = (skills || []).filter((s) => s.cat === cat);
          if (!catSkills.length) return null;
          const col = CAT_COLORS[cat] || CAT_COLORS.Frontend;
          return (
            <div key={cat} style={{ marginBottom: "2.75rem" }}>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: ".75rem",
                  marginBottom: "1.25rem",
                }}
              >
                <div
                  style={{
                    height: 4,
                    width: 24,
                    borderRadius: 4,
                    background: col.color,
                    boxShadow: `0 0 10px ${col.color}88`,
                  }}
                />
                <span
                  style={{
                    fontSize: ".8rem",
                    fontWeight: 900,
                    color: ink(col.color),
                    letterSpacing: ".1em",
                    textTransform: "uppercase",
                  }}
                >
                  {cat}
                </span>
                <span
                  style={{
                    fontSize: ".7rem",
                    fontWeight: 700,
                    color: "var(--text-muted)",
                    background: "var(--surface)",
                    border: "1px solid var(--border)",
                    borderRadius: 100,
                    padding: ".12rem .55rem",
                  }}
                >
                  {catSkills.length} skills
                </span>
                <div
                  style={{
                    flex: 1,
                    height: 1,
                    background: "linear-gradient(90deg, var(--border), transparent)",
                  }}
                />
              </div>
              <div
                className="pf-skills-subgrid"
                style={{
                  // even rows for any number of skills: 6 → 3×2, 4 → 4×1, 2 → 2×1
                  "--cols": catSkills.length % 4 === 0 || catSkills.length > 6 ? 4 : Math.min(3, catSkills.length),
                  "--cols-t": catSkills.length % 3 === 0 ? 3 : 2,
                }}
              >
                {catSkills.map((s) => (
                  <SkillCard
                    key={s.name}
                    skill={s}
                    colors={col}
                    percent={LEVEL_PCT[s.level] || 70}
                  />
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
