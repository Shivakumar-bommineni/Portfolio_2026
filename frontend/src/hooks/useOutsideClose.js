import { useRef } from 'react';
import { askConfirm } from '@/utils/confirm';

/**
 * Closes a window when the dark area around it is clicked: <div className="modal-overlay" {...outside}>.
 * If something was typed or chosen inside, it asks first. Pass null as onClose while saving.
 */
export default function useOutsideClose(onClose) {
  const pressedOutside = useRef(false);
  const changed = useRef(false);
  return {
    // Selecting text inside and letting go outside is not a click outside
    onMouseDown: (e) => { pressedOutside.current = e.target === e.currentTarget; },
    onChange: () => { changed.current = true; },
    onClick: async (e) => {
      if (!onClose || !pressedOutside.current || e.target !== e.currentTarget) return;
      if (changed.current && !(await askConfirm({ title: 'Close without saving?', text: 'What you typed here will be lost.', action: 'Close', cancel: 'Keep editing', warning: true }))) return;
      onClose();
    },
  };
}
