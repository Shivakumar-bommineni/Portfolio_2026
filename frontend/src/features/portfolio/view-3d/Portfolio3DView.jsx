import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import CyberStyles from "./styles/CyberStyles";
import CyberCanvas from "./components/CyberCanvas";
import CyberPreloader from "./components/CyberPreloader";
import CyberNavbar from "./components/CyberNavbar";
import ScrollSplitSection from "./components/ScrollSplitSection";
import CyberHero from "./sections/CyberHero";
import CyberStats from "./sections/CyberStats";
import CyberProjects from "./sections/CyberProjects";
import CyberAbout from "./sections/CyberAbout";
import CyberServices from "./sections/CyberServices";
import CyberSkills from "./sections/CyberSkills";
import CyberExperience from "./sections/CyberExperience";
import CyberContact from "./sections/CyberContact";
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

  // Always trigger the dramatic 1-100 cinematic preloader on load
  const [showPreloader, setShowPreloader] = useState(true);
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

  const handlePreloaderFinish = () => {
    setShowPreloader(false);
  };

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
      <SafeSection quiet><CyberCanvas /></SafeSection>

      {/* Cinematic 0-100 Shutter Split Preloader (Video 00:00 - 00:01) */}
      {showPreloader && <SafeSection quiet><CyberPreloader onFinish={handlePreloaderFinish} /></SafeSection>}

      {/* Cyber HUD Navbar with Owner Access, Theme Toggle & Dynamic Scroll-to-Top */}
      <CyberNavbar
        scrollTo={scrollTo}
        onSwitchToNormal={onSwitchToNormal}
        user={user}
        navigate={navigate}
        showScrollTop={showScrollTop}
        theme={theme}
        toggle={toggle}
      />

      {/* Hero Section with 3D Tilt Card & Scroll-Splitting Animation (Video 00:02 - 00:11) */}
      <CyberHero hero={hero} contact={contact} scrollTo={scrollTo} />

      {/* Stats Counter Strip (Scroll-driven converge & divide) */}
      <SafeSection><ScrollSplitSection>
        <CyberStats experience={experience} projects={projects} skills={skills} />
      </ScrollSplitSection></SafeSection>

      {/* 3D Perspective Card Showcase & Projects Grid */}
      <SafeSection><CyberProjects projects={projects} /></SafeSection>

      {/* About Me Section with Interactive Tabs */}
      <SafeSection><ScrollSplitSection>
        {({ leftX, rightX, rotateLeft, rotateRight }) => (
          <CyberAbout
            about={about}
            hero={hero}
            skills={skills}
            contact={contact}
            leftMotion={{ x: leftX, rotate: rotateLeft }}
            rightMotion={{ x: rightX, rotate: rotateRight }}
          />
        )}
      </ScrollSplitSection></SafeSection>

      {/* Capabilities & Engagements Section */}
      <SafeSection><ScrollSplitSection>
        <CyberServices scrollTo={scrollTo} />
      </ScrollSplitSection></SafeSection>

      {/* Technical Skills & 3D Glass Tech Stack Cards */}
      <SafeSection><ScrollSplitSection>
        <CyberSkills skills={skills} projects={projects} />
      </ScrollSplitSection></SafeSection>

      {/* Experience Timeline */}
      <SafeSection><ScrollSplitSection>
        <CyberExperience experience={experience} projects={projects} />
      </ScrollSplitSection></SafeSection>

      {/* Contact Section */}
      <SafeSection><ScrollSplitSection>
        {({ leftX, rightX, rotateLeft, rotateRight }) => (
          <CyberContact
            contact={contact}
            hero={hero}
            leftMotion={{ x: leftX, rotate: rotateLeft }}
            rightMotion={{ x: rightX, rotate: rotateRight }}
          />
        )}
      </ScrollSplitSection></SafeSection>

      <SafeSection quiet>
        <SiteFooter
          cyber
          hero={hero}
          contact={contact}
          experience={experience}
          projects={projects}
          links={FOOTER_LINKS}
          scrollTo={scrollTo}
          otherView={{ label: "Open the classic view", onClick: onSwitchToNormal }}
        />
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

      {/* Floating HUD Controls on bottom-left */}
      <div
        className="cy-dock"
        style={{
          position: "fixed",
          bottom: "clamp(12px, 3vw, 24px)",
          left: "clamp(12px, 3vw, 24px)",
          maxWidth: "calc(100vw - 24px)",
          zIndex: 99,
          display: "flex",
          alignItems: "center",
          gap: "8px",
          background: "rgba(15, 23, 42, 0.88)",
          backdropFilter: "blur(16px)",
          border: "1px solid rgba(99, 102, 241, 0.35)",
          borderRadius: "999px",
          padding: "5px 12px",
          boxShadow: "0 10px 28px rgba(2, 6, 23, 0.7), 0 0 20px rgba(59, 130, 246, 0.18)",
          fontFamily: "'Plus Jakarta Sans', sans-serif",
          flexWrap: "wrap",
        }}
      >
        <span
          style={{
            width: "7px",
            height: "7px",
            borderRadius: "50%",
            background: "#3b82f6",
            boxShadow: "0 0 8px #3b82f6",
          }}
        />
        <span className="cy-dock-extra" style={{ fontSize: "0.72rem", color: "#e2e8f0", fontWeight: 700, letterSpacing: "0.3px" }}>
          3D Showcase
        </span>

        {/* Replay intro button */}
        <button
          onClick={() => setShowPreloader(true)}
          title="Replay 0-100 cinematic intro"
          className="cy-dock-extra"
          style={{
            background: "rgba(59, 130, 246, 0.15)",
            border: "1px solid rgba(59, 130, 246, 0.4)",
            color: "#60a5fa",
            borderRadius: "999px",
            padding: "3px 8px",
            fontSize: "0.68rem",
            fontWeight: 700,
            cursor: "pointer",
          }}
        >
          REPLAY ⟳
        </button>

        {/* Switch to normal mode */}
        <button
          onClick={onSwitchToNormal}
          style={{
            background: "rgba(255, 255, 255, 0.1)",
            border: "1px solid rgba(255, 255, 255, 0.2)",
            color: "#ffffff",
            borderRadius: "999px",
            padding: "3px 10px",
            fontSize: "0.68rem",
            fontWeight: 700,
            cursor: "pointer",
            transition: "all 0.2s",
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.background = "#ffffff";
            e.currentTarget.style.color = "#000000";
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.background = "rgba(255, 255, 255, 0.1)";
            e.currentTarget.style.color = "#ffffff";
          }}
        >
          CLASSIC ✦
        </button>
      </div>
    </div>
  );
}
