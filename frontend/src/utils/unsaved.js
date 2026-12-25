import { askConfirm } from './confirm';

// The page with unsaved edits: its place in the browser history, or null when everything is saved
let pageIndex = null;
export const setUnsaved = (value) => { pageIndex = value ? window.history.state?.idx ?? 0 : null; };
export const hasUnsaved = () => pageIndex !== null;

/** true when nothing would be lost, or the person chose to leave anyway. */
export const canLeave = async () => pageIndex === null || askConfirm({
  title: 'Leave without saving?', text: 'Your changes on this page are not saved yet.', action: 'Leave', cancel: 'Stay here', warning: true,
});

// Back / Forward: the address has already changed, so put it back, ask, then go there again.
// App.jsx loads this file so that this listener is added before the router's own; otherwise the page is gone already.
let undoing = false;
window.addEventListener('popstate', async (e) => {
  if (undoing) { undoing = false; e.stopImmediatePropagation(); return; }
  if (pageIndex === null) return;
  const steps = (e.state?.idx ?? 0) - pageIndex;
  if (!steps) return;
  e.stopImmediatePropagation();
  undoing = true;
  window.history.go(-steps);
  if (await canLeave()) { pageIndex = null; window.history.go(steps); }
});
