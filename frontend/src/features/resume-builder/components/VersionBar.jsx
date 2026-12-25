import { useState } from 'react';
import { CopyPlus, PenLine, Trash2 } from 'lucide-react';
import FormModal, { Field, formError } from '@/components/ui/FormModal';
import { resumeVersionAPI } from '@/services/api';
import deleteItem from '@/utils/deleteItem';
import { canLeave } from '@/utils/unsaved';

/**
 * Chooses which resume is edited: the main one (public) or a private version of it.
 *   resume  what is on screen now, `saved` as it was last saved; onOpen(id or null) shows another one
 *   onCopied  the edits on screen are now safe in the new version
 */
export default function VersionBar({ versions, current, resume, saved, onOpen, onChanged, onCopied }) {
  const [form, setForm] = useState(null); // 'new' | 'rename'
  const [name, setName] = useState('');

  const choose = async (e) => { const id = e.target.value || null; if (await canLeave()) onOpen(id); };
  const show = (kind) => { setName(kind === 'rename' ? current.name : ''); setForm(kind); };
  const save = async () => {
    const wanted = name.trim();
    if (!wanted) throw formError('Give it a name, for example Frontend.');
    if (versions.some((v) => v.name.toLowerCase() === wanted.toLowerCase() && !(form === 'rename' && v.id === current.id))) throw formError('You already have a version with this name.');
    if (form === 'rename') {
      const { data } = await resumeVersionAPI.update(current.id, { name: wanted, data: saved }); // not the unsaved edits
      onChanged(data.version);
      setForm(null);
      return;
    }
    const { data } = await resumeVersionAPI.create({ name: wanted, data: resume });
    onCopied();
    onChanged(data.version);
    setForm(null);
    onOpen(data.version.id);
  };
  const remove = async () => {
    if (!(await deleteItem(`Delete the version “${current.name}”?`, () => resumeVersionAPI.delete(current.id), 'Your main resume stays. Jobs you sent this version to keep its name.'))) return;
    onCopied(); // nothing left to save
    onChanged(null, current.id);
    onOpen(null);
  };

  return (
    <div className="rv-bar">
      <label><span>Resume</span>
        <select className="filter-select" value={current?.id || ''} onChange={choose}>
          <option value="">Main resume</option>
          {versions.map((v) => <option key={v.id} value={v.id}>{v.name}</option>)}
        </select>
      </label>
      <small>{current ? 'Private version. Visitors never see it.' : 'Visitors download this one.'}</small>
      <div>
        <button type="button" className="ws-text-btn" onClick={() => show('new')}><CopyPlus size={15} /> Save as version</button>
        {current && (
          <>
            <button type="button" className="ws-text-btn" onClick={() => show('rename')}><PenLine size={15} /> Rename</button>
            <button type="button" className="ws-icon-btn is-danger" onClick={remove} aria-label={`Delete the version ${current.name}`} title="Delete this version"><Trash2 size={15} /></button>
          </>
        )}
      </div>
      {form && (
        <FormModal title={form === 'new' ? 'Save as a new version' : 'Rename version'} saveLabel={form === 'new' ? 'Create version' : 'Rename'} onSave={save} onClose={() => setForm(null)}>
          <Field label="Name" hint={form === 'new' ? 'A copy of what is on screen now. Then change it for that kind of job.' : undefined}>
            <input className="form-input" value={name} onChange={(e) => setName(e.target.value)} maxLength={100} placeholder="Frontend, Backend, Full stack…" data-focus="" />
          </Field>
        </FormModal>
      )}
    </div>
  );
}
