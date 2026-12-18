import { resumeAPI } from '../../../services/api';
import { normalizeResume, isLegacyResume } from '../config/normalize';
import { downloadResumePdf } from './resumePdf';

/**
 * The owner's latest saved resume (public endpoint). If nothing has been saved in the
 * current layout yet, the built-in default (the updated resume) is used — never old placeholder data.
 */
export async function fetchPublicResume() {
  let raw = null;
  try {
    const res = await resumeAPI.getPublic();
    raw = res.data?.data || null;
  } catch {
    raw = null; // offline / API asleep → still give the visitor the default resume
  }
  return !raw || isLegacyResume(raw) ? normalizeResume(null) : normalizeResume(raw);
}

export async function downloadLatestResume() {
  await downloadResumePdf(await fetchPublicResume());
}
