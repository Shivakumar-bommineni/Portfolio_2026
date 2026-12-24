import React from "react";
import { ink } from '@/utils/accentTextColor';
import { EdgeBeam, ShimmerBar } from "../animations";

/**
 * SkillCard
 * Reusable skill card with category accent, level pill, and animated proficiency bar.
 */
export default function SkillCard({ skill, colors, percent = 70 }) {
  return (
    <div
      className="skill-card-v2 edge-beam-card"
      style={{
        background: "var(--surface)",
        border: `1px solid ${colors.border}`,
        borderRadius: "var(--radius-lg)",
        padding: "1.3rem 1.15rem 1.15rem",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        gap: ".875rem",
        cursor: "default",
        position: "relative",
        overflow: "hidden",
      }}
    >
      <EdgeBeam />

      <div
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          right: 0,
          height: 2,
          background: `linear-gradient(90deg, transparent, ${colors.color}, transparent)`,
          opacity: 0.8,
        }}
      />

      <div>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            marginBottom: ".85rem",
          }}
        >
          <div
            className="skill-icon-badge"
            style={{
              width: 44,
              height: 44,
              borderRadius: 12,
              background: colors.bg,
              border: `1px solid ${colors.border}`,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: "1.5rem",
              transition: "transform .25s ease",
              boxShadow: `0 4px 12px ${colors.bg}`,
            }}
          >
            {skill.icon}
          </div>
          <span
            style={{
              fontSize: ".65rem",
              fontWeight: 800,
              letterSpacing: ".04em",
              textTransform: "uppercase",
              color: ink(colors.color),
              background: colors.bg,
              border: `1px solid ${colors.border}`,
              padding: ".2rem .5rem",
              borderRadius: 100,
            }}
          >
            {skill.level}
          </span>
        </div>
        <div
          style={{
            fontWeight: 800,
            fontSize: ".92rem",
            letterSpacing: "-.015em",
            color: "var(--text)",
          }}
        >
          {skill.name}
        </div>
      </div>

      <div>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: ".35rem",
          }}
        >
          <span
            style={{
              fontSize: ".68rem",
              fontWeight: 600,
              color: "var(--text-muted)",
            }}
          >
            Proficiency
          </span>
          <span
            style={{
              fontSize: ".72rem",
              fontWeight: 800,
              fontVariantNumeric: "tabular-nums",
              color: ink(colors.color),
            }}
          >
            {percent}%
          </span>
        </div>
        <ShimmerBar percent={percent} color={colors.color} />
      </div>
    </div>
  );
}
