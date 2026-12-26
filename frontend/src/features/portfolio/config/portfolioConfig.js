/* ── utility helpers for portfolio ── */
import { withLatestContent } from "./contentUpdate";

export const merge = (def, override) => {
  if (!override) return def;
  const result = { ...def };
  for (const key of Object.keys(override)) {
    if (
      override[key] &&
      typeof override[key] === "object" &&
      !Array.isArray(override[key])
    ) {
      result[key] = merge(def[key] || {}, override[key]);
    } else if (override[key] !== undefined && override[key] !== null) {
      // "" counts: a field the owner cleared stays empty
      result[key] = override[key];
    }
  }
  return result;
};

export const scrollTo = (id) =>
  document
    .getElementById(id)
    ?.scrollIntoView({ behavior: "smooth", block: "start" });

const CACHE_KEY = "pf_public_config";
const LISTS = ["skills", "experience", "projects"];

/** Defaults + saved config; a list that isn't a list is ignored so bad data can't break the page. */
export const buildConfig = (def, saved) => {
  const cfg = merge(def, withLatestContent(saved));
  LISTS.forEach((k) => {
    if (!Array.isArray(cfg[k])) cfg[k] = def[k];
    else cfg[k] = cfg[k].filter(Boolean);
  });
  return cfg;
};

/** Last portfolio that loaded fine, so visitors see the real content even when the server is down. */
export const readCachedConfig = () => {
  try {
    const saved = JSON.parse(localStorage.getItem(CACHE_KEY));
    return saved && typeof saved === "object" ? saved : null;
  } catch {
    return null;
  }
};

export const cacheConfig = (config) => {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify(config));
  } catch {
    /* storage full or blocked */
  }
};
