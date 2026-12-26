import React, { useState } from 'react';
import { countVisit } from '@/utils/countVisit';
import { toast } from '@/utils/toast';

const DownloadIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M12 3v12" /><path d="m7 11 5 5 5-5" /><path d="M5 21h14" />
  </svg>
);

/**
 * Downloads the owner's latest resume as a PDF. The PDF code is loaded only on click,
 * so it adds nothing to the initial page weight.
 */
export default function ResumeDownloadButton({ className = '', style, children = 'Download Resume', title = 'Download my latest resume (PDF)' }) {
  const [state, setState] = useState('idle'); // idle | busy | error

  const onClick = async () => {
    if (state === 'busy') return;
    setState('busy');
    try {
      const { downloadLatestResume } = await import('@/features/resume-builder/utils/publicResume');
      await downloadLatestResume();
      countVisit('resume');
      setState('idle');
    } catch {
      toast("Couldn't get the latest resume. The server may be waking up, so please try again in a minute.");
      setState('error');
      setTimeout(() => setState('idle'), 3500);
    }
  };

  return (
    <button
      type="button"
      className={className}
      style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '.5rem', cursor: state === 'busy' ? 'progress' : 'pointer', ...style }}
      onClick={onClick}
      disabled={state === 'busy'}
      title={title}
      aria-live="polite"
    >
      <DownloadIcon />
      {state === 'busy' ? 'Preparing PDF…' : state === 'error' ? 'Try again' : children}
    </button>
  );
}
