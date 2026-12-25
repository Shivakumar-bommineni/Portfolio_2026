import { useState } from 'react';
import { Pencil, RotateCcw } from 'lucide-react';
import { notesAPI } from '@/services/api';
import useUnsavedChanges from '@/hooks/useUnsavedChanges';
import { isGone, saveErrorText } from '@/utils/apiError';
import { askConfirm } from '@/utils/confirm';
import { toast } from '@/utils/toast';
import RichText from './RichText';

export const noteTag = (slug) => `prep:${slug}`;

/** The short note of a topic. An edited one is saved as a normal note, so it is also on the Notes page. */
export default function TopicNote({ topic, saved, onSaved }) {
  const text = saved ? saved.content || '' : topic.note;
  const [draft, setDraft] = useState(null);
  const [busy, setBusy] = useState(false);
  useUnsavedChanges(draft !== null && draft !== text);

  const save = async () => {
    if (!draft.trim()) { toast('The note is empty. Write something, or cancel.'); return; }
    setBusy(true);
    const note = saved
      ? { title: saved.title, content: draft, tags: saved.tags }
      : { title: `Prep: ${topic.title}`, content: draft, tags: ['prep', noteTag(topic.slug)] };
    try {
      const { data } = saved ? await notesAPI.update(saved.id, note) : await notesAPI.create(note);
      onSaved(topic.slug, data.note);
      setDraft(null);
    } catch (err) {
      if (saved && isGone(err)) { onSaved(topic.slug, null); toast('This note was deleted on the Notes page. Save again to keep your text.'); } else toast(saveErrorText(err, 'save the note'));
    }
    setBusy(false);
  };

  const reset = async () => {
    if (!(await askConfirm({ title: 'Go back to the original note?', text: 'Your own version will be deleted, also from Notes. This cannot be undone.' }))) return;
    setBusy(true);
    try { await notesAPI.delete(saved.id); onSaved(topic.slug, null); } catch (err) {
      if (isGone(err)) onSaved(topic.slug, null); else toast(saveErrorText(err, 'reset the note'));
    }
    setBusy(false);
  };

  if (draft !== null) {
    return (
      <div className="prep-edit">
        <textarea className="form-textarea" value={draft} onChange={(e) => setDraft(e.target.value)} rows={16} aria-label={`Note: ${topic.title}`} autoFocus />
        <p className="prep-muted">**bold**, `code`, lists with - and ``` for code blocks.</p>
        <div className="prep-actions">
          <button type="button" className="btn btn-primary btn-sm" onClick={save} disabled={busy}>{busy ? 'Saving…' : 'Save note'}</button>
          <button type="button" className="btn btn-outline btn-sm" onClick={() => setDraft(null)} disabled={busy}>Cancel</button>
        </div>
      </div>
    );
  }
  return (
    <div>
      <RichText text={text} />
      <div className="prep-actions">
        <button type="button" className="ws-text-btn" onClick={() => setDraft(text)}><Pencil size={14} /> Edit note</button>
        {saved && <button type="button" className="ws-text-btn" onClick={reset} disabled={busy}><RotateCcw size={14} /> Original note</button>}
        {saved && <span className="prep-muted">Your version, saved in Notes</span>}
      </div>
    </div>
  );
}
