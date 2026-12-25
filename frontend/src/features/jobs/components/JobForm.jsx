import { useState } from 'react';
import FormModal, { Field, formError } from '@/components/ui/FormModal';
import { jobAPI } from '@/services/api';
import { todayKey } from '@/utils/taskDates';
import { MAIN_RESUME, STAGES, fromLocalInput, toLocalInput } from '../utils/jobs';

const NEW = () => ({ company: '', role: '', stage: 'applied', location: '', salary: '', link: '', applied_on: todayKey(), follow_up_on: '', interview_at: null, resume_version_id: null, resume_name: '', notes: '' });

export default function JobForm({ job, versions, onSaved, onClose, onDelete }) {
  const [form, setForm] = useState(() => (job ? { ...NEW(), ...job } : NEW()));
  const [interview, setInterview] = useState(() => toLocalInput(job?.interview_at));
  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  // One list for three cases: a version, the main resume, and the name of a version that was deleted since
  const resume = form.resume_version_id ? `id:${form.resume_version_id}` : form.resume_name ? `name:${form.resume_name}` : '';
  const pickResume = (e) => {
    const [kind, ...rest] = e.target.value.split(':');
    const value = rest.join(':');
    setForm({ ...form, resume_version_id: kind === 'id' ? value : null, resume_name: kind === 'id' ? versions.find((v) => v.id === value).name : value });
  };
  const listed = versions.some((v) => v.id === form.resume_version_id);
  const oldName = resume && !listed && form.resume_name !== MAIN_RESUME ? form.resume_name : '';

  const save = async () => {
    if (!form.company.trim() || !form.role.trim()) throw formError('Company and role are required.');
    if (form.link.trim() && !/^https?:\/\//i.test(form.link.trim())) throw formError('The job link must start with https:// or http://.');
    const body = { ...form, interview_at: fromLocalInput(interview) };
    onSaved((await (job ? jobAPI.update(job.id, body) : jobAPI.create(body))).data.job);
  };

  return (
    <FormModal wide title={job ? 'Job application' : 'Add job application'} saveLabel={job ? 'Save changes' : 'Add job'} onSave={save} onClose={onClose}
      extra={job && <button type="button" className="btn btn-secondary btn-sm is-danger fm-left" onClick={onDelete}>Delete</button>}>
      <div className="fm-grid">
        <Field half label="Company *"><input className="form-input" value={form.company} onChange={set('company')} maxLength={150} data-focus={job ? undefined : ''} /></Field>
        <Field half label="Role *"><input className="form-input" value={form.role} onChange={set('role')} maxLength={150} placeholder="Full Stack Developer" /></Field>
        <Field half label="Stage"><select className="form-input" value={form.stage} onChange={set('stage')}>{STAGES.map((s) => <option key={s.key} value={s.key}>{s.label}</option>)}</select></Field>
        <Field half label="Resume you sent">
          <select className="form-input" value={resume} onChange={pickResume}>
            <option value="">Not noted</option>
            <option value={`name:${MAIN_RESUME}`}>{MAIN_RESUME}</option>
            {versions.map((v) => <option key={v.id} value={`id:${v.id}`}>{v.name}</option>)}
            {oldName && <option value={resume}>{oldName} (deleted)</option>}
          </select>
        </Field>
        <Field half label="Applied on"><input className="form-input" type="date" value={form.applied_on || ''} onChange={set('applied_on')} /></Field>
        <Field half label="Follow up on"><input className="form-input" type="date" value={form.follow_up_on || ''} onChange={set('follow_up_on')} /></Field>
        <Field half label="Interview"><input className="form-input" type="datetime-local" value={interview} onChange={(e) => setInterview(e.target.value)} /></Field>
        <Field half label="Salary"><input className="form-input" value={form.salary} onChange={set('salary')} maxLength={100} placeholder="8 to 10 LPA" /></Field>
        <Field half label="Location"><input className="form-input" value={form.location} onChange={set('location')} maxLength={150} placeholder="Hyderabad, remote…" /></Field>
        <Field half label="Job link"><input className="form-input" type="url" inputMode="url" value={form.link} onChange={set('link')} placeholder="https://" /></Field>
        <Field label="Notes"><textarea className="form-textarea" value={form.notes} onChange={set('notes')} maxLength={10000} placeholder="Contact person, questions they asked, what to prepare…" /></Field>
      </div>
    </FormModal>
  );
}
