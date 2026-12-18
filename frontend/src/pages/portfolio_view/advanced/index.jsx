import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import CyberStyles from "./CyberStyles";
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
import CyberFooter from "./sections/CyberFooter";
import PortfolioChat from "../../../components/portfolio_chat";

export default function AdvancedPortfolioView({ cfg, onSwitchToNormal, user, navigate, theme = "dark", toggle }) {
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
      <CyberCanvas />

      {/* Cinematic 0-100 Shutter Split Preloader (Video 00:00 - 00:01) */}
      {showPreloader && <CyberPreloader onFinish={handlePreloaderFinish} />}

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
      <ScrollSplitSection>
        <CyberStats />
      </ScrollSplitSection>

      {/* 3D Perspective Card Showcase & Projects Grid */}
      <ScrollSplitSection>
        <CyberProjects projects={projects} />
      </ScrollSplitSection>

      {/* About Me Section with Interactive Tabs */}
      <ScrollSplitSection>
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
      </ScrollSplitSection>

      {/* Capabilities & Engagements Section */}
      <ScrollSplitSection>
        <CyberServices scrollTo={scrollTo} />
      </ScrollSplitSection>

      {/* Technical Skills & 3D Glass Tech Stack Cards */}
      <ScrollSplitSection>
        <CyberSkills skills={skills} />
      </ScrollSplitSection>

      {/* Experience Timeline */}
      <ScrollSplitSection>
        <CyberExperience experience={experience} />
      </ScrollSplitSection>

      {/* Contact Section */}
      <ScrollSplitSection>
        {({ leftX, rightX, rotateLeft, rotateRight }) => (
          <CyberContact
            contact={contact}
            hero={hero}
            leftMotion={{ x: leftX, rotate: rotateLeft }}
            rightMotion={{ x: rightX, rotate: rotateRight }}
          />
        )}
      </ScrollSplitSection>

      {/* Cyber Footer */}
      <CyberFooter onSwitchToNormal={onSwitchToNormal} />

      {/* Interactive Cyber AI Chatbot with Holographic Animations */}
      <PortfolioChat isCyber={true} />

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
            style={{
              position: "fixed",
              bottom: "calc(clamp(1.5rem, 3vw, 2rem) + 54px)",
              right: "clamp(1rem, 3vw, 2rem)",
              zIndex: 299,
              background: "rgba(15, 23, 42, 0.9)",
              backdropFilter: "blur(14px)",
              WebkitBackdropFilter: "blur(14px)",
              border: "1px solid rgba(59, 130, 246, 0.45)",
              borderRadius: "10px",
              padding: "7px 14px",
              color: "#60a5fa",
              fontFamily: "'Plus Jakarta Sans', sans-serif",
              fontSize: "0.78rem",
              fontWeight: 700,
              letterSpacing: "0.4px",
              display: "flex",
              alignItems: "center",
              gap: "6px",
              cursor: "pointer",
              boxShadow: "0 8px 24px rgba(2, 6, 23, 0.65), 0 0 16px rgba(59, 130, 246, 0.2)",
              outline: "none",
            }}
          >
            <span style={{ fontSize: "0.7rem", color: "#60a5fa" }}>▲</span>
            <span>Top</span>
          </motion.button>
        )}
      </AnimatePresence>

      {/* Floating HUD Controls on bottom-left */}
      <div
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
        <span style={{ fontSize: "0.72rem", color: "#e2e8f0", fontWeight: 700, letterSpacing: "0.3px" }}>
          3D Showcase
        </span>

        {/* Quick HUD TOP shortcut when scrolled */}
        <AnimatePresence>
          {showScrollTop && (
            <motion.button
              initial={{ opacity: 0, scale: 0.8, width: 0 }}
              animate={{ opacity: 1, scale: 1, width: "auto" }}
              exit={{ opacity: 0, scale: 0.8, width: 0 }}
              transition={{ duration: 0.2 }}
              onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
              title="Scroll to Top"
              style={{
                background: "rgba(59, 130, 246, 0.16)",
                border: "1px solid rgba(59, 130, 246, 0.45)",
                color: "#60a5fa",
                borderRadius: "999px",
                padding: "3px 10px",
                fontSize: "0.68rem",
                fontWeight: 700,
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                gap: "4px",
              }}
            >
              <span style={{ fontSize: "0.65rem" }}>▲</span>
              <span>TOP</span>
            </motion.button>
          )}
        </AnimatePresence>

        {/* Replay intro button */}
        <button
          onClick={() => setShowPreloader(true)}
          title="Replay 0-100 cinematic intro"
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
