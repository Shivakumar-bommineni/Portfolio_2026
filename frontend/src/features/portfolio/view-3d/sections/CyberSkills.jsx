import React from "react";
import { motion } from "framer-motion";
import SkillsBoard from "../../shared/skills/SkillsBoard";

export default function CyberSkills({ skills = [], projects = [] }) {
  return (
    <section
      id="cyber-skills"
      style={{
        padding: "clamp(50px, 7vw, 90px) clamp(24px, 5.5vw, 64px)",
        maxWidth: "1200px",
        margin: "0 auto",
      }}
    >
      <div style={{ textAlign: "center", marginBottom: "clamp(32px, 5vw, 48px)" }}>
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          style={{
            fontFamily: "'JetBrains Mono', monospace",
            fontSize: "clamp(0.72rem, 1.8vw, 0.82rem)",
            letterSpacing: "3px",
            color: "#3b82f6",
            marginBottom: "8px",
            fontWeight: 700,
          }}
        >
          // SKILLS & TOOLS
        </motion.div>
        <motion.h2
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ delay: 0.1 }}
          style={{
            fontSize: "clamp(2rem, 4.5vw, 3.25rem)",
            fontWeight: 900,
            color: "#ffffff",
            letterSpacing: "1px",
            textTransform: "uppercase",
          }}
        >
          TECHNICAL SKILLS<span style={{ color: "#3b82f6" }}>.</span>
        </motion.h2>
      </div>

      <SkillsBoard cyber skills={skills} projects={projects} />
    </section>
  );
}
