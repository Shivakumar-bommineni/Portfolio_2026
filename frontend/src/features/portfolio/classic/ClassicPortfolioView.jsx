import React, { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import PortfolioChat from "@/features/chatbot/PortfolioChat";
import ClassicBaseStyles from "./styles/ClassicBaseStyles";
import Navbar from "./sections/Navbar";
import HeroSection from "./sections/HeroSection";
import AboutSection from "./sections/AboutSection";
import SkillsSection from "./sections/SkillsSection";
import ExperienceSection from "./sections/ExperienceSection";
import ProjectsSection from "./sections/ProjectsSection";
import ContactSection from "./sections/ContactSection";
import SiteFooter from "../shared/footer/SiteFooter";
import ClassicEffectStyles from "./styles/ClassicEffectStyles";
import ProjectFlow from "./sections/ProjectFlow";
import TechMarquee from "./sections/TechMarquee";
import RecruiterSnapshot from "./sections/RecruiterSnapshot";
import StackArchitecture from "./sections/StackArchitecture";
import SafeSection from "../shared/SafeSection";
import { scrollTo } from "../config/portfolioConfig";

const FOOTER_LINKS = [["About", "about"], ["Skills", "skills"], ["Experience", "experience"], ["Contact", "contact"]];

/** The classic one-page portfolio. Sections appear in the order written below. */
export default function ClassicPortfolioView({ cfg, onSwitchTo3D, user, navigate, theme, toggle }) {
  const { hero, about, skills, experience, projects, contact } = cfg;
  const [navScrolled, setNavScrolled] = useState(false);
  const [showScrollTop, setShowScrollTop] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      setNavScrolled(window.scrollY > 20);
      setShowScrollTop(window.scrollY > 420);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <div>
      <ClassicBaseStyles />
      <ClassicEffectStyles />
      <div id="pf-progress" aria-hidden="true" />

      <Navbar
        hero={hero}
        navScrolled={navScrolled}
        theme={theme}
        toggle={toggle}
        user={user}
        navigate={navigate}
        mobileNavOpen={mobileNavOpen}
        setMobileNavOpen={setMobileNavOpen}
        scrollTo={scrollTo}
        onSwitchToAdvanced={onSwitchTo3D}
      />

      <HeroSection
          hero={hero}
          skills={skills}
          experience={experience}
          projects={projects}
          contact={contact}
          scrollTo={scrollTo}
        />

      <SafeSection quiet><TechMarquee skills={skills} /></SafeSection>

      <SafeSection quiet><RecruiterSnapshot hero={hero} skills={skills} experience={experience} projects={projects} contact={contact} /></SafeSection>

      <SafeSection><AboutSection about={about} hero={hero} skills={skills} contact={contact} experience={experience} /></SafeSection>

      <SafeSection><SkillsSection skills={skills} projects={projects} /></SafeSection>

      <SafeSection quiet><StackArchitecture skills={skills} /></SafeSection>

      <SafeSection><ExperienceSection experience={experience} projects={projects} /></SafeSection>

      <SafeSection><ProjectsSection projects={projects} /></SafeSection>

      <SafeSection quiet><ProjectFlow projects={projects} /></SafeSection>

      <SafeSection><ContactSection contact={contact} hero={hero} /></SafeSection>

      <SafeSection quiet>
        <SiteFooter
          hero={hero}
          contact={contact}
          experience={experience}
          projects={projects}
          links={FOOTER_LINKS}
          scrollTo={scrollTo}
          otherView={{ label: "Open the 3D view", onClick: onSwitchTo3D }}
        />
      </SafeSection>

      <SafeSection quiet><PortfolioChat /></SafeSection>


      {/* Floating Scroll to Top button for Normal Mode */}
      <AnimatePresence>
        {showScrollTop && (
          <motion.button
            initial={{ opacity: 0, scale: 0.6, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.6, y: 20 }}
            whileHover={{ scale: 1.08 }}
            whileTap={{ scale: 0.94 }}
            transition={{ type: "spring", stiffness: 420, damping: 25 }}
            onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
            title="Scroll to Top"
            aria-label="Scroll to top"
            className="pf-top-btn"
            style={{
              zIndex: 299,
              background: theme === "dark" ? "rgba(15, 23, 42, 0.92)" : "rgba(255, 255, 255, 0.92)",
              backdropFilter: "blur(12px)",
              WebkitBackdropFilter: "blur(12px)",
              border: theme === "dark" ? "1px solid rgba(148, 163, 184, 0.25)" : "1px solid rgba(0, 0, 0, 0.12)",
              color: "var(--primary)",
              cursor: "pointer",
              boxShadow: "0 8px 24px rgba(0, 0, 0, 0.25)",
              outline: "none",
            }}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 19V5M5 12l7-7 7 7" /></svg>
          </motion.button>
        )}
      </AnimatePresence>

      {/* Floating pill to switch to Advanced 3D Mode */}
      <div
        className="pf-mode-pill"
        style={{
          position: "fixed",
          bottom: "clamp(12px, 3vw, 24px)",
          left: "clamp(12px, 3vw, 24px)",
          maxWidth: "calc(100vw - 24px)",
          zIndex: 99,
          display: "inline-flex",
          alignItems: "center",
          gap: "4px",
          background: theme === "dark" ? "rgba(17, 24, 39, 0.88)" : "rgba(255, 255, 255, 0.9)",
          backdropFilter: "blur(14px)",
          WebkitBackdropFilter: "blur(14px)",
          border: "1px solid var(--border)",
          borderRadius: "999px",
          padding: "4px",
          boxShadow: "var(--shadow)",
          fontFamily: "var(--font-mono)",
        }}
      >
        <span
          className="pf-mode-now"
          style={{
            fontSize: "0.72rem",
            fontWeight: 600,
            color: "var(--text)",
            background: "var(--surface-alt)",
            borderRadius: "999px",
            padding: "4px 10px",
          }}
        >
          Classic
        </span>
        <button
          onClick={onSwitchTo3D}
          style={{
            background: "transparent",
            border: "none",
            color: "var(--text-sec)",
            borderRadius: "999px",
            padding: "4px 10px",
            fontSize: "0.72rem",
            fontWeight: 600,
            cursor: "pointer",
            transition: "color 150ms ease, background-color 150ms ease",
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.color = "var(--primary)";
            e.currentTarget.style.background = "var(--primary-lt)";
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.color = "var(--text-sec)";
            e.currentTarget.style.background = "transparent";
          }}
        >
          3D Spotlight →
        </button>
      </div>
    </div>
  );
}
