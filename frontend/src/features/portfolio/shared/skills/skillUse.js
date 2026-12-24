const norm = (s = "") => s.toLowerCase().replace(/[^a-z0-9+#]/g, "");
const partsOf = (name) => name.split("/").map(norm).filter((x) => x.length > 1 && x !== "auth");

const uses = (skill, tag) => {
  const t = norm(tag);
  return partsOf(skill.name).some((n) => t === n || t === `${n}js` || (n.length > 2 && t.startsWith(n)));
};

/** Projects that list this skill in their tags. */
export const projectsUsing = (skill, projects = []) => projects.filter((p) => (p.tags || []).some((t) => uses(skill, t)));

/** Technologies in the current company's projects that are not in the skills list, without a level. */
export const extraTech = (skills = [], projects = []) => {
  const company = projects.find((p) => p.company)?.company;
  const seen = new Map();
  projects.filter((p) => company && p.company === company).forEach((p) => (p.tags || []).forEach((t) => {
    if (!seen.has(t) && !skills.some((s) => uses(s, t))) seen.set(t, p.title);
  }));
  return [...seen].map(([name, title]) => ({ name, title }));
};
