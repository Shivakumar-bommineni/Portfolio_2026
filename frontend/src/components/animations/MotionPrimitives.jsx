import React, { useRef, useState, useEffect } from "react";
import { motion, useScroll, useTransform, useReducedMotion } from "framer-motion";

/**
 * ScrollSplitSection
 * Applies smooth scroll-driven converge/divide motion to page sections.
 */
export function ScrollSplitSection({ children, id, style = {}, splitAxis = "both" }) {
  const ref = useRef(null);
  const shouldReduceMotion = useReducedMotion();
  const [isMobile, setIsMobile] = useState(
    () => typeof window !== "undefined" && window.innerWidth < 768
  );

  useEffect(() => {
    const onResize = () => setIsMobile(window.innerWidth < 768);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start end", "end start"],
  });

  const opacity = useTransform(scrollYProgress, [0, 0.16, 0.84, 1], [0.15, 1, 1, 0.15]);
  const scale = useTransform(scrollYProgress, [0, 0.18, 0.82, 1], [0.96, 1, 1, 0.96]);
  const y = useTransform(scrollYProgress, [0, 0.18, 0.82, 1], [36, 0, 0, -36]);

  const drift = isMobile ? 16 : 54;
  const leftX = useTransform(scrollYProgress, [0, 0.2, 0.8, 1], [-drift, 0, 0, -drift * 1.4]);
  const rightX = useTransform(scrollYProgress, [0, 0.2, 0.8, 1], [drift, 0, 0, drift * 1.4]);
  const rotateLeft = useTransform(scrollYProgress, [0, 0.2, 0.8, 1], [-1.5, 0, 0, -2]);
  const rotateRight = useTransform(scrollYProgress, [0, 0.2, 0.8, 1], [1.5, 0, 0, 2]);

  if (shouldReduceMotion) {
    return (
      <div id={id} style={style}>
        {typeof children === "function"
          ? children({ leftX: 0, rightX: 0, rotateLeft: 0, rotateRight: 0, scrollYProgress })
          : children}
      </div>
    );
  }

  return (
    <div
      ref={ref}
      id={id}
      style={{
        position: "relative",
        overflowX: "clip",
        ...style,
      }}
    >
      <motion.div
        style={{
          opacity,
          scale: splitAxis === "none" ? 1 : scale,
          y,
          willChange: "transform, opacity",
        }}
      >
        {typeof children === "function"
          ? children({ leftX, rightX, rotateLeft, rotateRight, scrollYProgress })
          : children}
      </motion.div>
    </div>
  );
}

/**
 * ScrollReveal
 * Lightweight GPU-composited entrance animation on viewport entry.
 */
export function ScrollReveal({ children, delay = 0, y = 20, style = {}, className = "" }) {
  const shouldReduceMotion = useReducedMotion();
  if (shouldReduceMotion) {
    return (
      <div className={className} style={style}>
        {children}
      </div>
    );
  }
  return (
    <motion.div
      className={className}
      style={style}
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-40px" }}
      transition={{ duration: 0.45, delay, ease: [0.16, 1, 0.3, 1] }}
    >
      {children}
    </motion.div>
  );
}

/**
 * EdgeBeam
 * Decorative traveling edge beam overlay for `.edge-beam-card` containers.
 */
export function EdgeBeam() {
  return <div className="card-border-beam" aria-hidden="true" />;
}

/**
 * TimelineFlowRail
 * Vertical timeline track with animated downward-flowing progress beam.
 */
export function TimelineFlowRail({ left = 20, top = 20, bottom = 20 }) {
  return (
    <div
      style={{
        position: "absolute",
        left,
        top,
        bottom,
        width: 3,
        borderRadius: 99,
        background: "var(--border)",
        overflow: "hidden",
      }}
    >
      <div
        style={{
          position: "absolute",
          inset: 0,
          background: "linear-gradient(180deg, var(--primary), var(--accent))",
          opacity: 0.22,
        }}
      />
      <div className="timeline-flow-beam" aria-hidden="true" />
    </div>
  );
}

/**
 * ShimmerBar
 * Animated progress/proficiency bar with GPU shimmer highlight.
 */
export function ShimmerBar({ percent = 70, color = "var(--primary)", height = 6 }) {
  return (
    <div
      style={{
        height,
        background: "var(--surface-alt)",
        borderRadius: 99,
        overflow: "hidden",
        position: "relative",
        border: "1px solid var(--border)",
      }}
    >
      <div
        style={{
          height: "100%",
          width: `${percent}%`,
          background: `linear-gradient(90deg, ${color}, var(--primary))`,
          borderRadius: 99,
          position: "relative",
          overflow: "hidden",
          boxShadow: `0 0 10px ${color}44`,
          transition: "width 0.8s cubic-bezier(0.16, 1, 0.3, 1)",
        }}
      >
        <div className="progress-shimmer-highlight" />
      </div>
    </div>
  );
}
