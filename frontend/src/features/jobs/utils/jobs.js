import { todayKey } from '@/utils/taskDates';

/** The stages of a job application, in order. The keys are the same in the backend (jobController.js). */
export const STAGES = [
  { key: 'applied', label: 'Applied', tone: '#3b82f6' },
  { key: 'interview', label: 'Interview', tone: '#8b5cf6' },
  { key: 'offer', label: 'Offer', tone: '#10b981' },
  { key: 'rejected', label: 'Rejected', tone: '#64748b' },
];
export const stageOf = (key) => STAGES.find((s) => s.key === key) || STAGES[0];
export const MAIN_RESUME = 'Main resume';

const isOpen = (job) => job.stage !== 'rejected';
export const hasInterviewAhead = (job) => isOpen(job) && Boolean(job.interview_at) && new Date(job.interview_at) > new Date();
/** Time to write or call again: the follow-up day is today or has passed. */
export const needsFollowUp = (job) => isOpen(job) && Boolean(job.follow_up_on) && job.follow_up_on <= todayKey();

export const timeText = (iso) => new Date(iso).toLocaleString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });

/** For <input type="datetime-local">, which has no time zone: the person's own one is meant. */
export const toLocalInput = (iso) => {
  if (!iso) return '';
  const d = new Date(iso);
  return new Date(d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
};
export const fromLocalInput = (text) => (text ? new Date(text).toISOString() : null);
