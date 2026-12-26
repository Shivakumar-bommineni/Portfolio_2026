import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import useDialog from '@/hooks/useDialog';
import { saveErrorText } from '@/utils/apiError';
import useOutsideClose from '@/hooks/useOutsideClose';

/**
 * A window with a form. A click outside closes it too, after asking if something was typed.
 *   onSave  async; an error it throws is shown here and the form stays open. Return false to stay open without one
 *   data-focus on a field puts the cursor there
 *   extra   optional buttons at the left of the footer, e.g. Delete
 */
export default function FormModal({ title, saveLabel = 'Save', onSave, onClose, extra, wide = false, children }) {
  const box = useRef(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const outside = useOutsideClose(saving ? null : onClose);
  useDialog(true, box, () => {});
  useEffect(() => { box.current.querySelector('[data-focus]')?.focus(); }, []); // after useDialog, which focuses the window

  const submit = async (e) => {
    e.preventDefault();
    if (saving) return;
    setSaving(true); setError('');
    try { if (await onSave() !== false) return; } catch (err) { setError(err.userText || saveErrorText(err, 'save')); }
    setSaving(false);
  };

  return createPortal(
    <div className="ws-portal">
      <div className="modal-overlay" {...outside}>
        <form ref={box} className={`modal fm${wide ? ' is-wide' : ''}`} role="dialog" aria-modal="true" aria-label={title} tabIndex={-1} onSubmit={submit} noValidate>
          <div className="fm-head"><h2>{title}</h2><button type="button" className="ws-icon-btn" onClick={onClose} aria-label="Close"><X size={18} /></button></div>
          {children}
          <div className="fm-foot">
            {error && <div className="alert alert-error" role="alert">{error}</div>}
            <div className="modal-footer">
              {extra}
              <button type="button" className="btn btn-secondary btn-sm" onClick={onClose} disabled={saving}>Cancel</button>
              <button type="submit" className="btn btn-primary btn-sm" disabled={saving}>{saving ? 'Saving…' : saveLabel}</button>
            </div>
          </div>
        </form>
      </div>
    </div>,
    document.body,
  );
}

/** Throw this in onSave for a message about the form itself. */
export const formError = (text) => Object.assign(new Error(text), { userText: text });

/** Label above its control; `half` puts two next to each other on wide screens. */
export function Field({ label, hint, half = false, children }) {
  return <label className={`fm-field${half ? ' is-half' : ''}`}><span>{label}</span>{children}{hint && <small>{hint}</small>}</label>;
}
