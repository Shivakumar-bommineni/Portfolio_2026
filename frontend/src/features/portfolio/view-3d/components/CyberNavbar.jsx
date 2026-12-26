import React, { useEffect, useState } from "react";

const LINKS = [["About", "cyber-about"], ["Projects", "cyber-projects"], ["Skills", "cyber-skills"], ["Experience", "cyber-experience"], ["Services", "cyber-services"], ["Contact", "cyber-contact"]];

const icon = { width: 17, height: 17, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round", "aria-hidden": true };

/** Id of the section on screen ("" on the hero) */
function useSection() {
  const [id, setId] = useState("");
  useEffect(() => {
    let frame = 0;
    const look = () => {
      frame = 0;
      let now = "";
      LINKS.forEach(([, key]) => {
        const el = document.getElementById(key);
        if (el && el.getBoundingClientRect().top < window.innerHeight * 0.4) now = key;
      });
      setId(now);
    };
    const onScroll = () => { frame = frame || requestAnimationFrame(look); };
    look();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => { cancelAnimationFrame(frame); window.removeEventListener("scroll", onScroll); };
  }, []);
  return id;
}

export default function CyberNavbar({ scrollTo, onSwitchToNormal, user, navigate, theme = "dark", toggle }) {
  const [open, setOpen] = useState(false);
  const section = useSection();
  const go = (id) => { setOpen(false); scrollTo(id); };
  const links = LINKS.map(([label, id]) => (
    <button key={id} type="button" aria-current={section === id ? "true" : undefined} onClick={() => go(id)}>{label}</button>
  ));

  return (
    <nav className="v3-nav" aria-label="Main">
      <div className="v3-nav-in">
        <div className="v3-brand" data-secret-logo onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}>
          <i aria-hidden="true">SB</i>
          <span>Shivakumar<small>Full Stack Developer</small></span>
        </div>
        <div className="v3-nav-links">{links}</div>
        <div className="v3-nav-end">
          {user && <button type="button" className="v3-nav-btn is-wide-only" onClick={() => navigate?.("/dashboard")}>Dashboard</button>}
          {onSwitchToNormal && <button type="button" className="v3-nav-btn is-wide-only" onClick={onSwitchToNormal}>Classic view</button>}
          {toggle && (
            <button type="button" className="v3-nav-icon" onClick={toggle} aria-label="Toggle theme" title={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}>
              {theme === "dark"
                ? <svg {...icon}><circle cx="12" cy="12" r="4.5" /><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></svg>
                : <svg {...icon}><path d="M21 12.8A9 9 0 1111.2 3 7 7 0 0021 12.8z" /></svg>}
            </button>
          )}
          <button type="button" className="v3-nav-icon mobile-toggle" aria-label={open ? "Close menu" : "Open menu"} aria-expanded={open} onClick={() => setOpen(!open)}>
            <svg {...icon}>{open ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}</svg>
          </button>
        </div>
      </div>
      {/* Floats over the page: a menu inside the flow would move the page as it closes */}
      {open && (
        <div className="v3-drawer">
          {links}
          {user && <button type="button" className="v3-btn" onClick={() => { setOpen(false); navigate?.("/dashboard"); }}>Dashboard</button>}
          {onSwitchToNormal && <button type="button" className="v3-btn" onClick={() => { setOpen(false); onSwitchToNormal(); }}>Open the classic view</button>}
        </div>
      )}
    </nav>
  );
}
