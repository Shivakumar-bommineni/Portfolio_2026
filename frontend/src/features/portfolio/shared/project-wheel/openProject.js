export const OPEN_PROJECT = "portfolio:open-project";

/** Scroll to the project cards and turn them to this project. */
export const openProject = (title) => window.dispatchEvent(new CustomEvent(OPEN_PROJECT, { detail: title }));

export const shortName = (t = "") => t.split(/\s[–-]\s|\s\(|\swith\s/i)[0].trim();

const COLORS = ["#3b82f6", "#8b5cf6", "#0ea5a4", "#22a559", "#ef6a4c", "#db4c8b", "#c98a12"];
export const projectColor = (i) => COLORS[i % COLORS.length];
