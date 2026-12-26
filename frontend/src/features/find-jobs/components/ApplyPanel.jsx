import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, Copy, Download, ExternalLink, EyeOff, Eye, FilePen, X } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import useDialog from '@/hooks/useDialog';
import { jobSearchAPI } from '@/services/api';
import { saveErrorText } from '@/utils/apiError';
import { toast } from '@/utils/toast';
import { downloadResumePdf } from '@/features/resume-builder/utils/resumePdf';
import { MODES, REGIONS, askedText, sourceName, verdictOf } from '../utils/sites';
import { resumeFor, saveResumeFor } from '../utils/jobResume';
import MailForm from './MailForm';
import WhyYou from './WhyYou';
import useOutsideClose from '@/hooks/useOutsideClose';

function CopyRow({ label, value, href, onOpen }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try { await navigator.clipboard.writeText(value); } catch { toast('This browser did not allow copying. Select the text and copy it.'); return; }
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };
  return (
    <li>
      <span>{label}</span>
      <p>{href ? <a href={href} target="_blank" rel="noreferrer" onClick={onOpen}>{value}</a> : value}</p>
      <button type="button" className="ws-icon-btn" onClick={copy} aria-label={`Copy ${label}`} title="Copy">{copied ? <Check size={15} /> : <Copy size={15} />}</button>
    </li>
  );
}

/**
 * One opening with what its form will ask. Nothing is sent from here: the person applies on the company's own page.
 *   asked     their page was just opened, so ask whether the application was sent
 *   onApplied adds it to the Job Tracker
 */
export default function ApplyPanel({ job, profile, answers, tracked, asked, onOpened, onApplied, onHide, onDetails, onClose }) {
  const box = useRef(null);
  const [more, setMore] = useState(null); // { job, questions } or { error }
  const [busy, setBusy] = useState(false);
  const outside = useOutsideClose(onClose);
  useDialog(true, box, onClose);
  useEffect(() => {
    let live = true;
    jobSearchAPI.get(job.id).then((res) => live && setMore(res.data)).catch((err) => live && setMore({ error: saveErrorText(err, 'load the description') }));
    return () => { live = false; };
  }, [job.id]);

  const d = profile.details;
  const rows = [
    ['Full name', d.name], ['Email', d.email], ['Phone', d.phone], ['City', answers.location || d.location], ['LinkedIn', d.linkedin], ['GitHub', d.github], ['Website', d.website],
    ['Experience', `${profile.years} years`], ['Skills', profile.skills.join(', ')], ['Notice period', answers.notice], ['Current salary', answers.current_ctc],
    ['Expected salary', answers.expected_ctc], ['Willing to relocate', answers.relocate], ['Summary', d.summary],
  ].filter(([, value]) => value);

  const navigate = useNavigate();
  const resume = async () => {
    try { await downloadResumePdf(await resumeFor(job)); } catch (err) { toast(saveErrorText(err, 'make the resume')); }
  };
  const edit = async () => {
    try { navigate(`/resume?version=${(await saveResumeFor(job)).id}`); } catch (err) { toast(saveErrorText(err, 'save the resume')); }
  };
  const yes = async () => { setBusy(true); await onApplied(job); setBusy(false); };
  const verdict = verdictOf(job);

  return createPortal(
    <div className="ws-portal">
      <div className="modal-overlay" {...outside}>
        <div ref={box} className="modal fm is-wide fj-panel" role="dialog" aria-modal="true" aria-label={`${job.title} at ${job.company}`} tabIndex={-1}>
          <div className="fm-head">
            <div><h2>{job.title}</h2><p>{[job.company, job.location].filter(Boolean).join(' · ')}</p></div>
            <button type="button" className="ws-icon-btn" onClick={onClose} aria-label="Close"><X size={18} /></button>
          </div>
          <div className="fj-tags">
            <span className="ws-chip" style={{ '--tone': verdict.tone }}>{verdict.label}</span>
            <span className="ws-chip" style={{ '--tone': MODES[job.mode].tone }}>{MODES[job.mode].short}</span>
            <span className="ws-chip" style={{ '--tone': '#3b82f6' }}>Experience asked: {askedText(job)}</span>
            {job.matched.map((s) => <span key={s} className="ws-chip" style={{ '--tone': '#8b5cf6' }}>{s}</span>)}
          </div>
          {REGIONS[job.region].warn && <p className="fj-warn">{REGIONS[job.region].warn}</p>}

          <WhyYou job={job} />

          <h3>Resume for this job</h3>
          <p className="fj-source">Your resume with the skills, projects and lines this job asks for moved to the top. Nothing is added or removed.</p>
          <div className="fj-tools">
            <button type="button" className="ws-text-btn" onClick={resume}><Download size={15} /> Download PDF</button>
            <button type="button" className="ws-text-btn" onClick={edit}><FilePen size={15} /> Edit in Resume Builder</button>
          </div>

          <h3>Where to apply</h3>
          <ul className="fj-copy">
            {job.apply_url !== job.url && <CopyRow label="Application form" value={job.apply_url} href={job.apply_url} onOpen={onOpened} />}
            <CopyRow label="Source (job page)" value={job.url} href={job.url} />
          </ul>
          <p className="fj-source">Found on {sourceName(job)}.{job.source === 'himalayas' && ' Himalayas may ask you to sign in before it shows the company\'s form. Check the company before you send your documents.'}</p>

          <h3>Or apply by email</h3>
          {!more ? <p className="fj-source">Loading…</p> : (
            <>
              <p className="fj-source">{more.email ? 'This post gives an address for resumes.' : 'This post gives no address. Use this if a recruiter sent you one.'}</p>
              <MailForm job={job} found={more.email} profile={profile} answers={answers} onOpened={onOpened} />
            </>
          )}

          <h3>Copy into their form</h3>
          <ul className="fj-copy">{rows.map(([label, value]) => <CopyRow key={label} label={label} value={value} />)}</ul>
          <div className="fj-tools">
            <button type="button" className="ws-text-btn" onClick={onDetails}>Edit notice period and salary</button>
          </div>

          {more?.questions?.length > 0 && (
            <>
              <h3>Their form asks</h3>
              <ul className="fj-asks">{more.questions.map((q, i) => <li key={i}>{q.label}{q.required && <b> (required)</b>}</li>)}</ul>
            </>
          )}

          <h3>About the job</h3>
          <div className="fj-desc">{!more ? 'Loading…' : more.error || more.job.description || 'No description was given. Open the job page to read it.'}</div>

          <div className="fm-foot">
            {asked && !tracked && (
              <div className="fj-asked" role="status">
                <span>Did you send the application?</span>
                <button type="button" className="btn btn-primary btn-sm" onClick={yes} disabled={busy}>{busy ? 'Adding…' : 'Yes, add to Job Tracker'}</button>
              </div>
            )}
            <div className="modal-footer">
              <button type="button" className="btn btn-secondary btn-sm fm-left" onClick={() => onHide(job)}>{job.hidden ? <><Eye size={15} /> Show again</> : <><EyeOff size={15} /> Hide</>}</button>
              {tracked && <span className="fj-done"><Check size={15} /> In your Job Tracker</span>}
              <a className="btn btn-primary btn-sm" href={job.apply_url} target="_blank" rel="noreferrer" onClick={onOpened}>{job.source === 'himalayas' ? 'Apply via Himalayas' : `Apply on ${job.company}`} <ExternalLink size={14} /></a>
            </div>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}
