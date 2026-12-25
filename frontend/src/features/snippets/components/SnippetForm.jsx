import { useState } from 'react';
import FormModal, { Field, formError } from '@/components/ui/FormModal';
import { snippetAPI } from '@/services/api';
import { LANGUAGES } from '../utils/highlight';

export default function SnippetForm({ snippet, onSaved, onClose, onDelete }) {
  const [form, setForm] = useState(() => (snippet ? { ...snippet, tags: (snippet.tags || []).join(', ') } : { title: '', language: 'javascript', code: '', notes: '', tags: '' }));
  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });
  const save = async () => {
    if (!form.title.trim() || !form.code.trim()) throw formError('Title and code are required.');
    const body = { ...form, tags: form.tags.split(',') };
    onSaved((await (snippet ? snippetAPI.update(snippet.id, body) : snippetAPI.create(body))).data.snippet);
  };
  // Tab writes spaces here. Escape first, then Tab, leaves the field with the keyboard
  const [free, setFree] = useState(false);
  const onKey = (e) => {
    if (e.key === 'Escape') { setFree(true); return; }
    if (e.key !== 'Tab' || e.shiftKey || free) return;
    e.preventDefault();
    e.stopPropagation();
    e.target.setRangeText('  ', e.target.selectionStart, e.target.selectionEnd, 'end');
    setForm({ ...form, code: e.target.value });
  };

  return (
    <FormModal wide title={snippet ? 'Edit snippet' : 'Add snippet'} saveLabel={snippet ? 'Save changes' : 'Add snippet'} onSave={save} onClose={onClose}
      extra={snippet && <button type="button" className="btn btn-secondary btn-sm is-danger fm-left" onClick={onDelete}>Delete</button>}>
      <div className="fm-grid">
        <Field half label="Title *"><input className="form-input" value={form.title} onChange={set('title')} maxLength={200} data-focus={snippet ? undefined : ''} /></Field>
        <Field half label="Language"><select className="form-input" value={form.language} onChange={set('language')}>{LANGUAGES.map(([key, name]) => <option key={key} value={key}>{name}</option>)}</select></Field>
        <Field label="Code *" hint="Tab adds spaces. Press Escape first to leave this field with Tab.">
          <textarea className="form-textarea code-input" value={form.code} onChange={set('code')} onKeyDown={onKey} onFocus={() => setFree(false)} maxLength={50000} spellCheck={false} wrap="off" />
        </Field>
        <Field label="Notes"><textarea className="form-textarea" value={form.notes} onChange={set('notes')} maxLength={5000} placeholder="When to use it" /></Field>
        <Field label="Tags" hint="Separate them with commas"><input className="form-input" value={form.tags} onChange={set('tags')} placeholder="react, hooks" /></Field>
      </div>
    </FormModal>
  );
}
