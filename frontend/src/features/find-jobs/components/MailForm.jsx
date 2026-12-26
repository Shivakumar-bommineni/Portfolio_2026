import { useState } from 'react';
import { Mail } from 'lucide-react';
import { applicationMail, isEmail } from '../utils/mail';

/**
 * Apply by email: for a job that was shared with an address and no form. Nothing is sent from here.
 *   job       { company, title } when it is known, else both are asked for
 *   onOpened  the mail app was asked to open: ({ to, company, title })
 */
export default function MailForm({ job, found, profile, answers, onOpened }) {
  const [to, setTo] = useState(found || '');
  const [company, setCompany] = useState('');
  const [title, setTitle] = useState('');
  const what = job || { company: company.trim(), title: title.trim() };
  const ready = isEmail(to) && what.company && what.title;
  return (
    <div className="fj-mail">
      {!job && (
        <>
          <input className="form-input" value={company} onChange={(e) => setCompany(e.target.value)} maxLength={150} placeholder="Company" aria-label="Company" />
          <input className="form-input" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={150} placeholder="Role" aria-label="Role" />
        </>
      )}
      <input className="form-input" type="email" value={to} onChange={(e) => setTo(e.target.value)} maxLength={200} placeholder="Recruiter's email" aria-label="Recruiter's email" />
      {ready
        ? <a className="btn btn-secondary btn-sm" href={applicationMail({ to, role: what.title, company: what.company, profile, answers })} onClick={() => onOpened({ to: to.trim(), ...what })}><Mail size={14} /> Write email</a>
        : <button type="button" className="btn btn-secondary btn-sm" disabled><Mail size={14} /> Write email</button>}
      <small>Your mail app opens with the message written. Attach your resume PDF before you send it.</small>
    </div>
  );
}
