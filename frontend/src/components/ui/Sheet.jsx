import { useRef } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion, useDragControls, useReducedMotion } from 'framer-motion';
import { X } from 'lucide-react';
import useDialog from '@/hooks/useDialog';

/**
 * Bottom sheet for phones: slides up, closes with the X, Escape, a tap outside or a drag down on its header.
 *   <Sheet open={open} onClose={close} title="Notifications" footer={<button/>}>…</Sheet>
 */
export default function Sheet({ open, onClose, title, footer, children, className = '' }) {
  const box = useRef(null);
  const drag = useDragControls();
  const reduced = useReducedMotion();
  useDialog(open, box, onClose);

  return createPortal(
    <AnimatePresence>
      {open && (
        <div key="sheet" className={`ws-portal ws-sheet-root ${className}`}>
          <motion.div className="ws-sheet-backdrop" onClick={onClose}
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: reduced ? 0 : 0.2 }} />
          <motion.div
            ref={box} className="ws-sheet" role="dialog" aria-modal="true" aria-label={title} tabIndex={-1}
            initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '105%' }}
            transition={reduced ? { duration: 0 } : { type: 'spring', stiffness: 420, damping: 38 }}
            drag="y" dragListener={false} dragControls={drag} dragConstraints={{ top: 0, bottom: 0 }} dragElastic={{ top: 0, bottom: 1 }}
            onDragEnd={(_, info) => { if (info.offset.y > 110 || info.velocity.y > 650) onClose(); }}
          >
            <div className="ws-sheet-head" onPointerDown={(e) => { if (!e.target.closest('button')) drag.start(e); }}>
              <span className="ws-grip" aria-hidden="true" />
              <h2>{title}</h2>
              <button type="button" className="ws-icon-btn" onClick={onClose} aria-label="Close"><X size={18} /></button>
            </div>
            <div className="ws-sheet-body">{children}</div>
            {footer && <div className="ws-sheet-foot">{footer}</div>}
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
