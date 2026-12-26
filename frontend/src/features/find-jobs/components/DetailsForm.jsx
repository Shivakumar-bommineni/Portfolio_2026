import { useState } from 'react';
import FormModal, { Field, formError } from '@/components/ui/FormModal';
import { jobSearchAPI } from '@/services/api';

/** What application forms ask and a resume does not say. */
export default function DetailsForm({ answers, years, onSaved, onClose }) {
  const [form, setForm] = useState({ years: String(years), notice: '', current_ctc: '', expected_ctc: '', relocate: '', location: '', ...answers });
  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });
  const save = async () => {
    if (form.years.trim() && !(Number(form.years) >= 0 && Number(form.years) <= 40)) throw formError('Years of experience must be a number, like 1.8.');
    await jobSearchAPI.saveAnswers(form);
    onSaved();
  };
  return (
    <FormModal wide title="My application details" onSave={save} onClose={onClose}>
      <div className="fm-grid">
        <Field half label="Years of experience" hint="Decides which jobs fit you"><input className="form-input" inputMode="decimal" value={form.years} onChange={set('years')} maxLength={5} /></Field>
        <Field half label="Notice period"><input className="form-input" value={form.notice} onChange={set('notice')} maxLength={100} placeholder="30 days" /></Field>
        <Field half label="Current salary"><input className="form-input" value={form.current_ctc} onChange={set('current_ctc')} maxLength={100} placeholder="LPA" /></Field>
        <Field half label="Expected salary"><input className="form-input" value={form.expected_ctc} onChange={set('expected_ctc')} maxLength={100} placeholder="LPA" /></Field>
        <Field half label="Willing to relocate"><input className="form-input" value={form.relocate} onChange={set('relocate')} maxLength={100} placeholder="Yes, anywhere in India" /></Field>
        <Field half label="Current city"><input className="form-input" value={form.location} onChange={set('location')} maxLength={100} placeholder="Hyderabad" /></Field>
      </div>
    </FormModal>
  );
}
