/** Accent colour adjusted for text: darker on the light theme, lighter on the dark one (see --ink-* in styles/refinements.css). */
export const ink = (color) => `color-mix(in srgb, ${color} var(--ink-mix), var(--ink-to))`;
