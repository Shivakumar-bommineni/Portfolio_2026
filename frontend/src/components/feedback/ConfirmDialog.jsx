import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Trash2, TriangleAlert } from 'lucide-react';
import useDialog from '@/hooks/useDialog';
import { setConfirmHost } from '@/utils/confirm';

/** Shows the questions asked with utils/confirm.js. Mounted once in App.jsx. */
export default function ConfirmDialog() {
  const [ask, setAsk] = useState(null);
  const box = useRef(null);
  const answer = (yes) => { ask?.resolve(yes); setAsk(null); };

  useEffect(() => {
    setConfirmHost((next) => setAsk((old) => { old?.resolve(false); return next; }));
    return () => setConfirmHost(null);
  }, []);
  useDialog(Boolean(ask), box, () => answer(false));

  if (!ask) return null;
  return createPortal(
    <div className="ws-portal">
      <div className="modal-overlay ws-confirm" onClick={(e) => e.target === e.currentTarget && answer(false)}>
        <div ref={box} className="modal" role="alertdialog" aria-modal="true" aria-labelledby="ws-confirm-title" tabIndex={-1}>
          <span className="ws-tile" style={{ '--tone': ask.warning ? '#f59e0b' : '#ef4444' }} aria-hidden="true">{ask.warning ? <TriangleAlert size={20} /> : <Trash2 size={20} />}</span>
          <h2 id="ws-confirm-title">{ask.title}</h2>
          {ask.text && <p>{ask.text}</p>}
          <div className="ws-confirm-actions">
            <button type="button" className="btn btn-secondary" onClick={() => answer(false)}>{ask.cancel || 'Cancel'}</button>
            <button type="button" className="btn btn-danger" onClick={() => answer(true)}>{ask.action || 'Delete'}</button>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}
