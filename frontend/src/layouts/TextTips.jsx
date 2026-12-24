import { useEffect } from 'react';

const TIP_MAX = 600;
const AREA = '.dash-layout, .ws-portal, .ws-sheet';

/** true while the text of `el` really is cut with "…" (one line, or a limited number of lines). */
const isCut = (el) => {
  const wide = el.scrollWidth > el.clientWidth + 1;
  const tall = el.scrollHeight > el.clientHeight + 1;
  if (!wide && !tall) return false;
  const css = getComputedStyle(el);
  const lines = css.webkitLineClamp;
  if (lines && lines !== 'none') return tall || wide;
  return wide && css.textOverflow === 'ellipsis' && css.overflowX !== 'visible';
};

/** What to show for the element under the pointer: its cut text, or the title="…" of a button. */
const findTip = (target) => {
  if (!(target instanceof Element) || !target.closest(AREA)) return null;
  for (let el = target; el && !el.matches(AREA); el = el.parentElement) {
    if (el.title || el.dataset.tip) return { el, text: el.title || el.dataset.tip };
    if (el instanceof HTMLElement && !el.matches('input, textarea, select') && isCut(el)) return { el, text: el.innerText.replace(/\s+/g, ' ').trim() };
  }
  return null;
};

/**
 * One rule for the whole workspace: text that does not fit is cut with "…" (class ws-cut for one line, ws-clamp for a few),
 * and hover, keyboard focus or a tap shows all of it. Buttons with a title="…" use the same bubble.
 * Mounted once in app/App.jsx; pages only add the class.
 */
export default function TextTips() {
  useEffect(() => {
    let tip = null; let host = null; let timer = 0;

    const hide = () => {
      clearTimeout(timer);
      tip?.remove(); tip = null;
      if (host?.dataset.tip) { host.title = host.dataset.tip; delete host.dataset.tip; }
      host = null;
    };
    const show = (found, delay) => {
      if (found.el === host) return;
      hide();
      host = found.el;
      if (host.title) { host.dataset.tip = host.title; host.removeAttribute('title'); } // no second bubble from the browser
      timer = setTimeout(() => {
        if (!host?.isConnected) return;
        tip = document.createElement('div');
        tip.className = 'ws-tip';
        tip.setAttribute('role', 'tooltip');
        tip.textContent = found.text.length > TIP_MAX ? `${found.text.slice(0, TIP_MAX)}…` : found.text;
        document.body.append(tip);
        const at = host.getBoundingClientRect();
        const box = tip.getBoundingClientRect();
        const above = at.top - box.height - 8;
        tip.style.left = `${Math.max(8, Math.min(at.left + at.width / 2 - box.width / 2, document.documentElement.clientWidth - box.width - 8))}px`;
        tip.style.top = `${above >= 8 ? above : at.bottom + 8}px`;
      }, delay);
    };

    const over = (e) => {
      if (e.pointerType !== 'mouse') return;
      const found = findTip(e.target);
      if (found) show(found, 300); else hide();
    };
    const leave = (e) => { if (!e.relatedTarget) hide(); };
    const focus = (e) => {
      if (!e.target.matches?.(':focus-visible')) return;
      const found = findTip(e.target) || [...e.target.querySelectorAll('*')].filter((el) => el instanceof HTMLElement && isCut(el)).map((el) => findTip(el))[0];
      if (found) show(found, 0);
    };
    // A tap shows text that has no other action; a tap on a card or button does what it always does
    const tap = (e) => {
      if (e.pointerType === 'mouse') return;
      hide();
      const found = findTip(e.target);
      if (!found || found.el.dataset.tip || found.el.title || getComputedStyle(e.target).cursor === 'pointer') return;
      show(found, 0);
      setTimeout(() => { if (host === found.el) hide(); }, 3000);
    };
    const press = (e) => { if (e.pointerType === 'mouse') hide(); };
    const key = (e) => { if (e.key === 'Escape') hide(); };

    const events = [['pointerover', over], ['pointerout', leave], ['pointerdown', press], ['click', tap], ['focusin', focus], ['focusout', hide], ['keydown', key]];
    events.forEach(([name, fn]) => document.addEventListener(name, fn));
    window.addEventListener('scroll', hide, true);
    return () => {
      hide();
      events.forEach(([name, fn]) => document.removeEventListener(name, fn));
      window.removeEventListener('scroll', hide, true);
    };
  }, []);
  return null;
}
