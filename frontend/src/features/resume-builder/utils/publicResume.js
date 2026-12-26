import { resumeAPI } from '@/services/api';
import { normalizeResume, isLegacyResume } from '../config/normalizeResume';
import { downloadResumePdf } from './resumePdf';

/**
 * The owner's latest saved resume (public endpoint). If nothing has been saved in the
 * current layout yet, the built-in default (the updated resume) is used — never old placeholder data.
 */
export async function fetchPublicResume() {
  // A failed request throws: the built-in resume could be out of date, so it is not handed out in its place
  const res = await resumeAPI.getPublic();
  const raw = res.data?.data || null;
  return !raw || isLegacyResume(raw) ? normalizeResume(null) : normalizeResume(raw);
}

export async function downloadLatestResume() {
  await downloadResumePdf(await fetchPublicResume());
}
