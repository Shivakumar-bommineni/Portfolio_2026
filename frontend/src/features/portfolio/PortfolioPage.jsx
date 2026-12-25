import useDockAutoHide from "./hooks/useDockAutoHide";
import React, { useEffect, useState, Suspense } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { useTheme } from "@/context/ThemeContext";
import { useAuth } from "@/context/AuthContext";
import { portfolioAPI } from "@/services/api";
import ErrorBoundary from "@/components/feedback/ErrorBoundary";
import { lazyPage } from "@/utils/lazyPage";
import { countVisit } from "@/utils/countVisit";
import { toast } from "@/utils/toast";
import { DEFAULT_CONFIG } from "./config/defaultPortfolio";
import { buildConfig, cacheConfig, readCachedConfig } from "./config/portfolioConfig";
import useScrollEffects from "./hooks/useScrollEffects";
import useTextAndTiltEffects from "./hooks/useTextAndTiltEffects";
import usePointerEffects from "./hooks/usePointerEffects";
import useSecretLogin from "./hooks/useSecretLogin";
import ClassicPortfolioView from "./classic/ClassicPortfolioView";

const Portfolio3DView = lazyPage(() => import("./view-3d/Portfolio3DView"));

/** The 3D view failed (old device, blocked WebGL, lost connection): continue in the classic view. */
function BackToClassic({ onSwitch }) {
  useEffect(() => {
    toast("The 3D view couldn't load here, so this is the classic view.", "info");
    onSwitch();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return null;
}

export default function PortfolioPage() {
  const { theme = "dark", toggle } = useTheme() || {};
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [cfg, setCfg] = useState(() => buildConfig(DEFAULT_CONFIG, readCachedConfig()));

  // Mode Selection: Default to "normal" (Classic Mode). Advanced mode loads on /advanced, ?mode=advanced, or user switch
  const [mode, setMode] = useState(() => {
    if (typeof window === "undefined") return "normal";
    if (window.location.pathname === "/advanced") return "advanced";
    const params = new URLSearchParams(window.location.search);
    const urlMode = params.get("mode");
    if (urlMode === "advanced") return "advanced";
    if (urlMode === "normal") return "normal";
    const saved = localStorage.getItem("portfolio_mode");
    if (saved === "advanced") return "advanced";
    return "normal";
  });

  const handleSetMode = (newMode) => {
    setMode(newMode);
    localStorage.setItem("portfolio_mode", newMode);
  };

  useDockAutoHide();
  useEffect(() => { if (!loading && !user) countVisit("view"); }, [loading, user]);

  useEffect(() => {
    if (location.pathname === "/advanced") {
      setMode("advanced");
      return;
    }
    const params = new URLSearchParams(location.search);
    const urlMode = params.get("mode");
    if (urlMode === "normal" || urlMode === "advanced") {
      setMode(urlMode);
    }
  }, [location.search, location.pathname]);

  useEffect(() => {
    window.scrollTo(0, 0);
    document.title = "Shivakumar Bommineni · Full Stack Developer";
    // On failure the last loaded (or built-in) content stays, and it loads again when the server is back.
    const loadConfig = () => portfolioAPI
      .getPublic()
      .then((res) => {
        if (!res.data.config) return;
        setCfg(buildConfig(DEFAULT_CONFIG, res.data.config));
        cacheConfig(res.data.config);
      })
      .catch(() => window.addEventListener("app:backend-up", loadConfig, { once: true }));
    loadConfig();
    return () => window.removeEventListener("app:backend-up", loadConfig);
  }, []);

  useEffect(() => {
    if (mode !== "normal" || !cfg.theme?.primary) return undefined;
    const { primary } = cfg.theme;
    const accent = cfg.theme.accent || "#7c3aed";
    // Text uses --primary, so nudge it toward the theme ink to stay readable; buttons use --grad (full colour).
    const ink = (c) => (theme === "dark" ? `color-mix(in srgb, ${c} 52%, #bfdbfe)` : `color-mix(in srgb, ${c} 86%, #0f172a)`);
    const vars = {
      "--primary": ink(primary),
      "--primary-dk": primary,
      "--accent": ink(accent),
      "--grad": `linear-gradient(135deg, ${primary}, ${accent})`,
    };
    const root = document.documentElement.style;
    Object.entries(vars).forEach(([k, v]) => root.setProperty(k, v));
    // Hand the colours back so they don't leak into the login page / dashboard.
    return () => Object.keys(vars).forEach((k) => root.removeProperty(k));
  }, [cfg.theme, mode, theme]);

  useScrollEffects(mode === "normal");
  useTextAndTiltEffects(true);
  usePointerEffects(true);
  useSecretLogin(navigate, user);

  // ── 3D view (/advanced) ──
  if (mode === "advanced") {
    return (
      <ErrorBoundary fallback={() => <BackToClassic onSwitch={() => handleSetMode("normal")} />}>
        <Suspense fallback={<div className="full-loader"><div className="spinner" /></div>}>
        <Portfolio3DView
          cfg={cfg}
          onSwitchToNormal={() => handleSetMode("normal")}
          user={user}
          navigate={navigate}
          theme={theme}
          toggle={toggle}
        />
        </Suspense>
      </ErrorBoundary>
    );
  }

  return (
    <ClassicPortfolioView
      cfg={cfg}
      onSwitchTo3D={() => handleSetMode("advanced")}
      user={user}
      navigate={navigate}
      theme={theme}
      toggle={toggle}
    />
  );
}
