import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import CyberStyles from "./styles/CyberStyles";
import "./styles/view3d.css";
import PortraitField from "./components/PortraitField";
import CyberNavbar from "./components/CyberNavbar";
import Hero3D from "./sections/Hero3D";
import About3D from "./sections/About3D";
import Projects3D from "./sections/Projects3D";
import Skills3D from "./sections/Skills3D";
import Experience3D from "./sections/Experience3D";
import Services3D from "./sections/Services3D";
import Contact3D from "./sections/Contact3D";
import SiteFooter from "../shared/footer/SiteFooter";
import SafeSection from "../shared/SafeSection";
import PortfolioChat from "@/features/chatbot/PortfolioChat";

const FOOTER_LINKS = [["About", "cyber-about"], ["Skills", "cyber-skills"], ["Experience", "cyber-experience"], ["Contact", "cyber-contact"]];

export default function Portfolio3DView({ cfg, onSwitchToNormal, user, navigate, theme = "dark", toggle }) {
  // Enforce obsidian dark background on body so no white background can ever show in advanced view
  useEffect(() => {
    const prevBodyBg = document.body.style.backgroundColor;
    const prevHtmlBg = document.documentElement.style.backgroundColor;
    document.body.style.backgroundColor = "#070b14";
    document.documentElement.style.backgroundColor = "#070b14";
    return () => {
      document.body.style.backgroundColor = prevBodyBg;
      document.documentElement.style.backgroundColor = prevHtmlBg;
    };
  }, []);

  const [showScrollTop, setShowScrollTop] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      // Show when scrolled past hero section (~420px)
      setShowScrollTop(window.scrollY > 420);
    };
    window.addEventListener("scroll", handleScroll, { passive: true });
    handleScroll();
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const scrollTo = (id) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: "smooth" });
    }
  };

  const { hero = {}, about = {}, skills = [], experience = [], projects = [], contact = {} } = cfg || {};

  return (
    <div className="cyber-root">
      <CyberStyles />
      {/* The photo and its field of points, behind everything */}
      <SafeSection quiet><PortraitField /></SafeSection>

      <CyberNavbar
        scrollTo={scrollTo}
        onSwitchToNormal={onSwitchToNormal}
        user={user}
        navigate={navigate}
        theme={theme}
        toggle={toggle}
      />

      <div className="v3">
        <SafeSection><Hero3D hero={hero} contact={contact} skills={skills} scrollTo={scrollTo} /></SafeSection>
        <SafeSection><About3D about={about} hero={hero} skills={skills} experience={experience} projects={projects} /></SafeSection>
        <SafeSection><Projects3D projects={projects} /></SafeSection>
        <SafeSection><Skills3D skills={skills} projects={projects} /></SafeSection>
        <SafeSection><Experience3D experience={experience} projects={projects} /></SafeSection>
        <SafeSection><Services3D scrollTo={scrollTo} /></SafeSection>
        <SafeSection><Contact3D contact={contact} /></SafeSection>
      </div>

      <SafeSection quiet>
        <div className="v3-footer">
        <SiteFooter
          hero={hero}
          contact={contact}
          experience={experience}
          projects={projects}
          links={FOOTER_LINKS}
          scrollTo={scrollTo}
          otherView={{ label: "Open the classic view", onClick: onSwitchToNormal }}
        />
        </div>
      </SafeSection>

      {/* Interactive Cyber AI Chatbot with Holographic Animations */}
      <SafeSection quiet><PortfolioChat isCyber={true} /></SafeSection>

      {/* Floating Animated Screen "▲ TOP" Button (Appears when scrolled past hero, like AI button) */}
      <AnimatePresence>
        {showScrollTop && (
          <motion.button
            initial={{ opacity: 0, scale: 0.6, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.6, y: 20 }}
            whileHover={{ scale: 1.06, boxShadow: "0 10px 28px rgba(59, 130, 246, 0.45)" }}
            whileTap={{ scale: 0.94 }}
            transition={{ type: "spring", stiffness: 420, damping: 25 }}
            onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
            title="Scroll to Top"
            aria-label="Scroll to top"
            className="pf-top-btn"
            style={{
              zIndex: 299,
              background: "rgba(15, 23, 42, 0.9)",
              backdropFilter: "blur(14px)",
              WebkitBackdropFilter: "blur(14px)",
              border: "1px solid rgba(59, 130, 246, 0.45)",
              color: "#60a5fa",
              cursor: "pointer",
              boxShadow: "0 8px 24px rgba(2, 6, 23, 0.65), 0 0 16px rgba(59, 130, 246, 0.2)",
              outline: "none",
            }}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 19V5M5 12l7-7 7 7" /></svg>
          </motion.button>
        )}
      </AnimatePresence>

    </div>
  );
}
