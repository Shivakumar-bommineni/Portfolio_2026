import React, { useEffect, useRef } from "react";
import { SunIcon, MoonIcon } from "../../shared/PortfolioIcons";
import ResumeDownloadButton from "../../shared/ResumeDownloadButton";

export default function Navbar({
  hero,
  navScrolled,
  theme,
  toggle,
  user,
  navigate,
  mobileNavOpen,
  setMobileNavOpen,
  scrollTo,
  onSwitchToAdvanced,
}) {
  const linksRef = useRef(null);
  const pillRef = useRef(null);

  // Sliding highlight pill: rests on the active section link and follows hover, like a magic nav.
  useEffect(() => {
    const wrap = linksRef.current, pill = pillRef.current;
    if (!wrap || !pill) return undefined;
    const btns = () => Array.from(wrap.querySelectorAll(".nav-link-underline"));
    let hovered = null;
    // Only write when the value really changes: a no-op classList write still queues a mutation
    // record, and this observer watches class changes (it would otherwise re-trigger itself forever).
    const setOn = (b, on) => { if (b.classList.contains("pf-pill-on") !== on) b.classList.toggle("pf-pill-on", on); };
    const place = (btn) => {
      if (!btn) { if (pill.style.opacity !== "0") pill.style.opacity = "0"; btns().forEach((b) => setOn(b, false)); return; }
      pill.style.opacity = "1";
      pill.style.width = `${btn.offsetWidth}px`;
      pill.style.transform = `translateX(${btn.offsetLeft}px)`;
      btns().forEach((b) => setOn(b, b === btn));
    };
    const sync = () => place(hovered || wrap.querySelector(".nav-link-underline.is-active"));
    const onOver = (e) => { const b = e.target.closest(".nav-link-underline"); if (b) { hovered = b; sync(); } };
    const onOut = () => { hovered = null; sync(); };
    wrap.addEventListener("pointerover", onOver);
    wrap.addEventListener("pointerleave", onOut);
    const mo = new MutationObserver(sync);
    mo.observe(wrap, { subtree: true, attributes: true, attributeFilter: ["class"] });
    window.addEventListener("resize", sync);
    const ro = new ResizeObserver(sync);
    ro.observe(wrap);
    document.fonts?.ready.then(sync);
    sync();
    return () => { wrap.removeEventListener("pointerover", onOver); wrap.removeEventListener("pointerleave", onOut); mo.disconnect(); ro.disconnect(); window.removeEventListener("resize", sync); };
  }, []);

  // scroll-driven morph (full-width bar -> floating capsule): continuous, so there is no abrupt jump
  const navRef = useRef(null);
  useEffect(() => {
    const nav = navRef.current;
    if (!nav) return undefined;
    const dark = theme === "dark";
    const baseH = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--nav-h")) || 68;
    let raf = 0;
    const apply = () => {
      raf = 0;
      const p = Math.min(1, Math.max(0, (window.scrollY - 8) / 110));
      const e = p * p * (3 - 2 * p);
      const vw = document.documentElement.clientWidth;
      const target = Math.min(1140, vw - 24);
      const st = nav.style;
      st.top = `${(10 * e).toFixed(2)}px`;
      st.width = `${(vw + (target - vw) * e).toFixed(2)}px`;
      st.height = `${(baseH + (62 - baseH) * e).toFixed(2)}px`;
      st.borderRadius = `${(999 * e).toFixed(1)}px`;
      st.background = dark ? `rgba(9,13,22,${(0.85 * e).toFixed(3)})` : `rgba(255,255,255,${(0.85 * e).toFixed(3)})`;
      const blur = `blur(${(16 * e).toFixed(1)}px)`;
      st.backdropFilter = blur; st.webkitBackdropFilter = blur;
      st.border = `1px solid color-mix(in srgb, color-mix(in srgb, var(--primary) 22%, var(--border)) ${(e * 100).toFixed(0)}%, transparent)`;
      st.boxShadow = `0 10px 30px -12px rgba(0,0,0,${(0.45 * e).toFixed(3)})`;
    };
    const req = () => { if (!raf) raf = requestAnimationFrame(apply); };
    window.addEventListener("scroll", req, { passive: true });
    window.addEventListener("resize", req);
    apply();
    return () => { window.removeEventListener("scroll", req); window.removeEventListener("resize", req); cancelAnimationFrame(raf); };
  }, [theme]);

  return (
    <nav
      className={navScrolled ? "pf-capsule" : ""}
      ref={navRef}
      style={{ position: "fixed", top: 0, left: 0, right: 0, margin: "0 auto", zIndex: 100, willChange: "width, top, height" }}
    >
      <div className="p-nav-inner">
        <a className="p-nav-brand" href="#hero">
          <div className="sb-mark" data-secret-logo>
            <span className="sb-mark-text">{hero.avatarText || "SB"}</span>
          </div>
          <div className="p-brand-text">
            <span className="p-brand-title">
              {hero.handle && hero.handle.includes("_") ? (
                <>
                  <span>{hero.handle.split("_")[0]}</span>
                  <span className="p-brand-accent">_{hero.handle.split("_").slice(1).join("_")}</span>
                </>
              ) : (
                <span>{hero.handle || "ShivaKumar_B"}</span>
              )}
            </span>
            <span className="p-brand-badge">
              <span className="p-brand-pulse" />
              <span>Full Stack Dev</span>
            </span>
          </div>
        </a>
        <div className="p-nav-links" ref={linksRef}>
          <span className="pf-nav-pill" ref={pillRef} aria-hidden="true" />
          {[
            ["About", "about"],
            ["Skills", "skills"],
            ["Experience", "experience"],
            ["Projects", "projects"],
            ["Contact", "contact"],
          ].map(([l, id]) => (
            <button
              key={id}
              className="nav-link-underline"
              onClick={() => scrollTo(id)}
              style={{
                padding: ".5rem 1rem",
                border: "none",
                background: "none",
                cursor: "pointer",
                fontSize: ".855rem",
                fontWeight: 600,
                color: "var(--text-sec)",
                transition: "color .2s",
                fontFamily: "inherit",
              }}
            >
              {l}
            </button>
          ))}
        </div>
        <div className="p-nav-actions">
          <ResumeDownloadButton className="pf-nav-resume p-desktop-only" title="Download my latest resume (PDF)">Resume ↓</ResumeDownloadButton>
          <button className="theme-btn" onClick={toggle} title="Toggle theme">
            {theme === "dark" ? <SunIcon /> : <MoonIcon />}
          </button>
          {user && (
            <button className="login-btn p-desktop-only" onClick={() => navigate("/dashboard")}>
              Dashboard
            </button>
          )}
          <button
            className="p-mobile-menu-btn"
            onClick={() => setMobileNavOpen(!mobileNavOpen)}
            aria-label="Toggle navigation menu"
          >
            {mobileNavOpen ? (
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
              </svg>
            ) : (
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <line x1="3" y1="12" x2="21" y2="12" />
                <line x1="3" y1="6" x2="21" y2="6" />
                <line x1="3" y1="18" x2="21" y2="18" />
              </svg>
            )}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileNavOpen && (
        <div
          className="p-mobile-drawer"
          style={{
            background: "var(--surface)",
            borderBottom: "1px solid var(--border)",
            padding: "1.25rem 1.5rem",
            boxShadow: "0 20px 40px rgba(0,0,0,0.12)",
            display: "flex",
            flexDirection: "column",
            gap: ".75rem",
          }}
        >
          {[
            ["About", "about"],
            ["Skills", "skills"],
            ["Experience", "experience"],
            ["Projects", "projects"],
            ["Contact", "contact"],
          ].map(([l, id]) => (
            <button
              key={id}
              onClick={() => {
                scrollTo(id);
                setMobileNavOpen(false);
              }}
              style={{
                background: "none",
                border: "none",
                borderBottom: "1px solid var(--border)",
                padding: ".65rem 0",
                textAlign: "left",
                fontSize: "1rem",
                fontWeight: 700,
                color: "var(--text)",
                cursor: "pointer",
                fontFamily: "inherit",
              }}
            >
              {l}
            </button>
          ))}
          {onSwitchToAdvanced && (
            <button
              onClick={() => {
                onSwitchToAdvanced();
                setMobileNavOpen(false);
              }}
              style={{
                background: "linear-gradient(135deg, #ff2e5b, #b51239)",
                border: "none",
                color: "#ffffff",
                padding: "10px",
                borderRadius: "8px",
                fontSize: ".85rem",
                fontWeight: 700,
                cursor: "pointer",
                textAlign: "center",
                marginTop: "6px",
              }}
            >
              ⚡ Switch to 3D Spotlight Mode
            </button>
          )}
          {user && (
            <button
              className="btn btn-primary"
              style={{ width: "100%", marginTop: ".5rem", padding: ".75rem" }}
              onClick={() => {
                setMobileNavOpen(false);
                navigate("/dashboard");
              }}
            >
              Go to Dashboard
            </button>
          )}
        </div>
      )}
    </nav>
  );
}
