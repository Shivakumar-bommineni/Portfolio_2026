import { DEFAULT_CONFIG } from "./defaultPortfolio";

const shortTitle = (t = "") => t.split(/\s[–-]\s|\s\(/)[0].trim().toLowerCase();
const OLD_BIO = "Building high-performance web applications with Node.js";
const OLD_PARAGRAPHS = ["Hey! I'm Shivakumar Bommineni, a full stack developer with a deep love", "I enjoy working on challenging problems", "When I'm not coding, I'm actively preparing"];

/**
 * Brings a portfolio saved before `contentVersion` up to date: the CHRP projects are added, the two current
 * jobs get their exact dates and text, and the first bio/about texts are replaced (only if never edited).
 * Everything else the owner saved stays. The editor saves the new version, and from then on the saved copy
 * is used as it is, so later edits and deletions are respected.
 */
export const withLatestContent = (saved) => {
  if (!saved || typeof saved !== "object" || saved.contentVersion >= DEFAULT_CONFIG.contentVersion) return saved;
  const out = { ...saved, contentVersion: DEFAULT_CONFIG.contentVersion };

  if (Array.isArray(saved.projects)) {
    const old = saved.projects.filter(Boolean);
    const latest = DEFAULT_CONFIG.projects;
    const have = new Set(old.map((p) => shortTitle(p.title)));
    out.projects = [
      ...latest.filter((p) => !have.has(shortTitle(p.title)) && p.company === "CHRP-INDIA"),
      ...old.map((p) => ({ ...(latest.find((l) => shortTitle(l.title) === shortTitle(p.title)) || {}), ...p })),
    ].map((p, i) => ({ ...p, num: String(i + 1).padStart(2, "0") }));
  }
  if (Array.isArray(saved.experience)) {
    out.experience = saved.experience.filter(Boolean).map((e) => {
      const job = /chrp/i.test(e.company) ? "CHRP" : /perennial/i.test(e.company) ? "Perennial" : null;
      return (job && DEFAULT_CONFIG.experience.find((d) => d.company.startsWith(job))) || e;
    });
  }
  if (saved.hero?.bio?.startsWith(OLD_BIO)) out.hero = { ...saved.hero, bio: DEFAULT_CONFIG.hero.bio };
  if (Array.isArray(saved.about?.paragraphs)) {
    out.about = {
      ...saved.about,
      paragraphs: saved.about.paragraphs.map((p, i) => (typeof p === "string" && OLD_PARAGRAPHS[i] && p.startsWith(OLD_PARAGRAPHS[i]) ? DEFAULT_CONFIG.about.paragraphs[i] : p)),
    };
  }
  return out;
};
