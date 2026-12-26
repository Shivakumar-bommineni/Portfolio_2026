import { resumeAPI, resumeVersionAPI } from '@/services/api';
import { DEFAULT_RESUME } from '@/features/resume-builder/config/defaultResume';
import { tailorResume, versionName } from './tailor';

const find = async (job) => (await resumeVersionAPI.getAll()).data.versions.find((v) => v.name === versionName(job));
const main = async () => (await resumeAPI.get()).data.data || DEFAULT_RESUME;

/** The resume for this job: the copy saved for it (with the person's own edits), else one prepared now. */
export const resumeFor = async (job) => {
  const saved = await find(job);
  return saved ? (await resumeVersionAPI.get(saved.id)).data.version.data : tailorResume(await main(), job.matched);
};

/** Saves it as a resume version, once per job, and gives that version. */
export const saveResumeFor = async (job) => (await find(job))
  || (await resumeVersionAPI.create({ name: versionName(job), data: tailorResume(await main(), job.matched) })).data.version;
