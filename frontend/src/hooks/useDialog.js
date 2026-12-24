import { useEffect, useRef } from 'react';

const FOCUSABLE = 'a[href], button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex="0"]';
const openDialogs = [];

/** Keyboard and scroll behaviour of a dialog: Escape closes the top one, Tab stays inside, the page behind does not scroll. */
export default function useDialog(open, boxRef, onClose) {
  const close = useRef(onClose);
  close.current = onClose;

  useEffect(() => {
    if (!open) return undefined;
    const me = {};
    const opener = document.activeElement;
    openDialogs.push(me);
    document.documentElement.setAttribute('data-dialog-open', '');
    boxRef.current?.focus({ preventScroll: true });

    const onKey = (e) => {
      if (openDialogs[openDialogs.length - 1] !== me) return;
      if (e.key === 'Escape') { e.preventDefault(); close.current?.(); return; }
      if (e.key !== 'Tab' || !boxRef.current) return;
      const items = [...boxRef.current.querySelectorAll(FOCUSABLE)].filter((el) => el.offsetParent !== null);
      if (!items.length) { e.preventDefault(); return; }
      const [first, last] = [items[0], items[items.length - 1]];
      const now = document.activeElement;
      if (e.shiftKey && (now === first || now === boxRef.current)) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && now === last) { e.preventDefault(); first.focus(); }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      openDialogs.splice(openDialogs.indexOf(me), 1);
      if (!openDialogs.length) document.documentElement.removeAttribute('data-dialog-open');
      if (opener?.isConnected) opener.focus({ preventScroll: true });
    };
  }, [open, boxRef]);
}
