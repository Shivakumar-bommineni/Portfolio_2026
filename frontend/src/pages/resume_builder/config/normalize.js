import { DEFAULT_RESUME, SCHEMA_VERSION } from './defaultResume';

const arr = (v) => (Array.isArray(v) ? v : []);
const str = (v) => (typeof v === 'string' ? v : '');

const normExperience = (e = {}) => ({
  role: str(e.role),
  company: str(e.company),
  location: str(e.location),
  startDate: str(e.startDate),
  endDate: str(e.endDate),
  bullets: arr(e.bullets).map(str),
  projects: arr(e.projects).map((p = {}) => ({
    title: str(p.title),
    intro: str(p.intro),
    bullets: arr(p.bullets).map(str),
  })),
});

const normEducation = (e = {}) => ({
  degree: str(e.degree),
  school: str(e.school),
  startDate: str(e.startDate),
  endDate: str(e.endDate),
  grade: str(e.grade) || (e.gpa ? `GPA: ${e.gpa}` : ''),
});

const LEGACY_SKILL_LABELS = [
  ['languages', 'Languages'],
  ['frameworks', 'Frameworks & Libraries'],
  ['databases', 'Databases'],
  ['tools', 'Dev Tools & Cloud'],
];

/** True when saved data predates the current schema (old layout / old placeholder content). */
export const isLegacyResume = (raw) =>
  !!raw && typeof raw === 'object' && (Number(raw.schemaVersion) || 1) < SCHEMA_VERSION;

/** Always returns a safe, current-schema resume (never throws on old or partial data). */
export function normalizeResume(raw) {
  if (!raw || typeof raw !== 'object') return structuredClone(DEFAULT_RESUME);

  let skills;
  if (Array.isArray(raw.skills)) {
    skills = raw.skills.map((s = {}) => ({ label: str(s.label), value: str(s.value) }));
  } else if (raw.skills && typeof raw.skills === 'object') {
    skills = LEGACY_SKILL_LABELS.filter(([k]) => raw.skills[k]).map(([k, label]) => ({
      label,
      value: str(raw.skills[k]),
    }));
  } else {
    skills = [];
  }

  return {
    schemaVersion: SCHEMA_VERSION,
    header: { ...DEFAULT_RESUME.header, ...(raw.header || {}) },
    summary: str(raw.summary),
    skills,
    experience: arr(raw.experience).map(normExperience),
    education: arr(raw.education).map(normEducation),
    certifications: arr(raw.certifications).map(str),
    projects: arr(raw.projects).map((p = {}) => ({
      name: str(p.name),
      desc: str(p.desc),
      tech: str(p.tech),
      link: str(p.link),
    })),
  };
}
