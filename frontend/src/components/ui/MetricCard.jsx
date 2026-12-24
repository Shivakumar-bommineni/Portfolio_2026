import React, { useEffect, useRef, useState } from "react";

/** Counts up to `value` when it first arrives (and between updates); instant for reduced motion. */
function useCountUp(value) {
  const target = Number(value) || 0;
  const [shown, setShown] = useState(0);
  const from = useRef(0);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) { from.current = target; setShown(target); return undefined; }
    const start = from.current, t0 = performance.now();
    let raf = 0;
    const step = (t) => {
      const p = Math.min(1, Math.max(0, (t - t0) / 900));
      from.current = Math.round(start + (target - start) * (1 - (1 - p) ** 3));
      setShown(from.current);
      if (p < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [target]);
  return shown;
}

/**
 * MetricCard
 * Compact theme-aware KPI card for dashboard and workspace views.
 */
export default function MetricCard({ num, label, sub, color = "#3b82f6", icon, onClick, unknown = false }) {
  const shown = useCountUp(num);
  return (
    <div
      className="stat-card-v2"
      onClick={onClick}
      style={{
        cursor: onClick ? "pointer" : "default",
        padding: "1rem 1.125rem",
        background: "var(--surface)",
        borderRadius: "14px",
        border: "1px solid var(--border)",
        position: "relative",
        overflow: "hidden",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        gap: ".55rem",
      }}
    >
      <div
        style={{
          position: "absolute",
          right: "-18%",
          top: "-15%",
          width: "65%",
          height: "130%",
          background: `radial-gradient(ellipse at right center, ${color}24 0%, transparent 72%)`,
          pointerEvents: "none",
        }}
      />

      <div
        style={{
          position: "relative",
          zIndex: 1,
          display: "flex",
          alignItems: "flex-start",
          justifyContent: "space-between",
          gap: ".5rem",
        }}
      >
        <div>
          <div
            style={{
              fontSize: "1.65rem",
              fontWeight: 800,
              lineHeight: 1.05,
              letterSpacing: "-0.5px",
              color: "var(--text)",
            }}
          >
            {unknown ? "–" : shown}
          </div>
          <div
            style={{
              fontSize: ".84rem",
              fontWeight: 700,
              color: "var(--text-sec)",
              marginTop: ".3rem",
            }}
          >
            {label}
          </div>
        </div>
        <div
          style={{
            width: 34,
            height: 34,
            borderRadius: "10px",
            background: `${color}18`,
            border: `1px solid ${color}38`,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            color,
            flexShrink: 0,
          }}
        >
          {icon}
        </div>
      </div>

      <div
        style={{
          position: "relative",
          zIndex: 1,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: ".5rem",
          marginTop: ".15rem",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: ".5rem", minWidth: 0 }}>
          <span
            style={{
              height: 3,
              width: 22,
              background: color,
              borderRadius: 2,
              flexShrink: 0,
            }}
          />
          <span
            className="metric-sub"
            style={{
              fontSize: ".72rem",
              color: "var(--text-muted)",
              fontWeight: 500,
              whiteSpace: "nowrap",
              overflow: "hidden",
              textOverflow: "ellipsis",
            }}
          >
            {sub}
          </span>
        </div>
        {onClick && (
          <div
            style={{
              width: 24,
              height: 24,
              borderRadius: "50%",
              background: `${color}1a`,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color,
              flexShrink: 0,
              transition: "transform .2s",
            }}
            className="stat-arrow"
          >
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <line x1="5" y1="19" x2="19" y2="5" />
              <polyline points="9 5 19 5 19 15" />
            </svg>
          </div>
        )}
      </div>
    </div>
  );
}
