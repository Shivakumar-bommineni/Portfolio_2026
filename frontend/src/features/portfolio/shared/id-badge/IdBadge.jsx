import React, { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import ErrorBoundary from '@/components/feedback/ErrorBoundary';

// three.js is heavy — load it only when the badge is actually rendered (desktop widths).
const loadLanyard = () => import('./Lanyard');
const Lanyard = lazy(loadLanyard);

const W = 1024, H = 1440;

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}

function loadImg(src) {
  return new Promise((res) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = src; });
}

/** Paints the card faces (front: ID card, back: stack) and the printed strap; returns data URLs. */
async function paintCards({ name, title, skills, accent, accent2, ink, location }) {
  const photo = await loadImg('/shivakumar_profile.webp');
  const mk = (w = W, h = H) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
  const mono = '"JetBrains Mono", ui-monospace, monospace';
  const sans = 'system-ui, "Segoe UI", sans-serif';
  const initials = name.split(' ').map((w) => w[0]).join('').slice(0, 2).toUpperCase();

  const base = (ctx) => {
    const g = ctx.createLinearGradient(0, 0, W * 0.4, H);
    g.addColorStop(0, '#171a2e'); g.addColorStop(1, '#0a0c18');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    // header band with the lanyard slot sitting inside it
    ctx.fillStyle = accent; ctx.fillRect(0, 0, W, 250);
    ctx.fillStyle = 'rgba(255,255,255,.12)'; ctx.beginPath(); ctx.moveTo(0, 250); ctx.lineTo(W, 150); ctx.lineTo(W, 250); ctx.closePath(); ctx.fill();
    // logo mark + labels
    ctx.fillStyle = ink; roundRect(ctx, 64, 168, 66, 66, 16); ctx.fill();
    ctx.fillStyle = accent; ctx.font = `800 28px ${sans}`; ctx.textAlign = 'center'; ctx.fillText(initials, 97, 211);
    ctx.fillStyle = ink; ctx.textAlign = 'left'; ctx.font = `700 34px ${mono}`; ctx.fillText('DEVELOPER ID', 150, 212);
    ctx.textAlign = 'right'; ctx.fillText('NO. 001', W - 64, 212);
  };

  // FRONT
  const [fc, f] = mk(); base(f);
  f.save(); roundRect(f, 232, 330, 560, 560, 56); f.clip();
  if (photo) { const sc = Math.max(560 / photo.width, 560 / photo.height); f.drawImage(photo, 232 + (560 - photo.width * sc) / 2, 330, photo.width * sc, photo.height * sc); }
  else { f.fillStyle = accent; f.fillRect(232, 330, 560, 560); }
  f.restore();
  f.strokeStyle = accent; f.lineWidth = 8; roundRect(f, 232, 330, 560, 560, 56); f.stroke();
  f.textAlign = 'left'; f.fillStyle = '#fff'; f.font = `800 92px ${sans}`;
  const parts = name.split(' '); f.fillText(parts[0] || '', 80, 1005); f.fillText(parts.slice(1).join(' '), 80, 1100);
  f.fillStyle = accent2; f.font = `600 36px ${mono}`; f.fillText(title.toUpperCase(), 80, 1170);
  f.fillStyle = 'rgba(255,255,255,.18)'; f.fillRect(80, 1210, W - 160, 3);
  f.fillStyle = '#22c55e'; f.beginPath(); f.arc(96, 1291, 13, 0, 7); f.fill();
  f.fillStyle = '#d7ffe6'; f.font = `700 32px ${mono}`; f.fillText('AVAILABLE', 124, 1303);
  f.textAlign = 'right'; f.fillStyle = 'rgba(255,255,255,.7)'; f.font = `500 30px ${mono}`;
  f.fillText(location, W - 80, 1280); f.fillText('React × Node × Postgres', W - 80, 1326);

  // BACK
  const [bc, b] = mk(); base(b);
  b.textAlign = 'left'; b.fillStyle = '#fff'; b.font = `800 72px ${sans}`; b.fillText('My stack', 80, 380);
  b.fillStyle = accent2; b.font = `600 32px ${mono}`; b.fillText('TOOLS I SHIP WITH', 80, 436);
  let y = 500;
  skills.slice(0, 8).forEach((sk, i) => {
    b.fillStyle = 'rgba(255,255,255,.07)'; roundRect(b, 80, y, W - 160, 92, 22); b.fill();
    b.fillStyle = accent; b.font = `700 30px ${mono}`; b.fillText(String(i + 1).padStart(2, '0'), 112, y + 60);
    b.fillStyle = '#fff'; b.font = `600 42px ${sans}`; b.fillText(sk, 200, y + 62); y += 110;
  });
  b.textAlign = 'center'; b.fillStyle = 'rgba(255,255,255,.55)'; b.font = `500 28px ${mono}`; b.fillText('TAP THE CARD TO FLIP IT BACK', W / 2, 1392);

  // STRAP: a wide image that repeats along the band
  const [sc, sx] = mk(1024, 128);
  sx.fillStyle = accent; sx.fillRect(0, 0, 1024, 128);
  sx.fillStyle = ink; sx.font = `700 40px ${mono}`; sx.textBaseline = 'middle'; sx.textAlign = 'left';
  sx.fillText(`${name.toUpperCase()}  ✦  FULL STACK  ✦`, 24, 66);
  sx.fillStyle = 'rgba(0,0,0,.18)'; sx.fillRect(0, 0, 1024, 10); sx.fillRect(0, 118, 1024, 10);

  return { front: fc.toDataURL('image/png'), back: bc.toDataURL('image/png'), strap: sc.toDataURL('image/png') };
}

// Just below the big card: the card hangs 212px down and is 220 to 340px high (see `target` in IdBadge).
const HINT_TOP = '236px + clamp(220px, 100vh - 280px, 340px)';

function Hint({ contact, variant, hintRef, under }) {
  const link = { width: 40, height: 40, borderRadius: '50%', display: 'grid', placeItems: 'center', fontWeight: 700, fontSize: 13,
    textDecoration: 'none', color: 'inherit', border: '1px solid currentColor', opacity: .85, pointerEvents: 'auto', position: 'relative', zIndex: 70 };
  return (
    <div ref={hintRef} style={{ transition: 'opacity .25s, visibility .25s', ...(under ? { position: 'sticky', top: `calc(${HINT_TOP})`, marginTop: `calc(${HINT_TOP} - 100px)` } : { position: 'absolute', left: 0, right: 0, bottom: 0 }), textAlign: 'center', pointerEvents: 'none', color: variant === 'cyber' ? '#9fe9f5' : 'var(--text-sec)' }}>
      <div style={{ fontFamily: 'ui-monospace, monospace', fontSize: 11, letterSpacing: '.18em', marginBottom: 10 }}>DRAG THE BADGE · TAP TO FLIP</div>
      <div style={{ display: 'flex', gap: 10, justifyContent: 'center' }}>
        {contact.linkedin && <a style={link} href={contact.linkedin} target="_blank" rel="noreferrer" aria-label="LinkedIn">in</a>}
        {contact.github && <a style={link} href={contact.github} target="_blank" rel="noreferrer" aria-label="GitHub">Gh</a>}
        {contact.email && <a style={link} href={`mailto:${contact.email}`} aria-label="Email">@</a>}
      </div>
    </div>
  );
}

/**
 * Hanging 3D ID badge (React Bits "Lanyard" – real rope physics, drag / throw / click-to-flip).
 * variant: "classic" | "cyber" only changes the card accent colours.
 */
export default function IdBadge({ hero = {}, skills = [], contact = {}, variant = 'classic', className = '', style }) {
  const [faces, setFaces] = useState(null);
  const [near, setNear] = useState(false);
  const [broken, setBroken] = useState(false); // no WebGL, or the 3D code didn't load → plain picture of the card
  const [shown, setShown] = useState(false);
  const [wide, setWide] = useState(() => typeof window !== 'undefined' && window.matchMedia('(min-width: 960px)').matches);
  const [geo, setGeo] = useState({ anchor: 0.5, size: 0.5, strap: 0.5, top: 0.14, op: 1 });
  const ref = useRef(null);
  const hintRef = useRef(null);

  useEffect(() => {
    const mq = window.matchMedia('(min-width: 960px)');
    const on = () => setWide(mq.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);

  // On desktop, fetch the 3D code once the page is idle so the badge is ready when About scrolls in.
  useEffect(() => {
    if (!wide || navigator.connection?.saveData) return undefined;
    const t = setTimeout(() => { loadLanyard().catch(() => {}); }, 2500);
    return () => clearTimeout(t);
  }, [wide]);

  // Load three.js / paint the card only when the section is near the viewport.
  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    if (typeof IntersectionObserver === 'undefined') { setNear(true); return undefined; }
    const far = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setNear(true); far.disconnect(); } }, { rootMargin: '600px' });
    far.observe(el);
    return () => far.disconnect();
  }, [wide]);

  // The badge hangs from the top of the screen from the About section to the end of the page.
  // In the About section it sits big in its column; once you scroll past, it glides to a small
  // docked card at the right edge. Values are eased every frame, so the rope physics reacts naturally.
  useEffect(() => {
    if (!wide) { setShown(false); return undefined; }
    const el = ref.current;
    if (!el) return undefined;
    const cur = { anchor: 0.5, size: 0.5, strap: 0.5, top: 0.14, op: 1 };
    const section = el.closest('section') || el;
    let raf = 0, isShown = false, first = true;
    // px layout: the holder sits just under the navbar; strap length and card size are in px,
    // converted to fractions of the viewport (what the Lanyard component expects).
    const frac = (px, vh) => px / vh;
    const target = () => {
      const r = el.getBoundingClientRect();
      const vw = window.innerWidth, vh = window.innerHeight;
      const reached = r.top < vh * 0.55;
      const bigCard = Math.max(220, Math.min(340, vh - 280));
      const cardBottom = 92 + 120 + bigCard;
      // Big only while the card still fits inside the About section, so it never covers the next heading.
      const big = section.getBoundingClientRect().bottom > cardBottom + 70;
      // Docked: sized to the empty margin beside the content. No margin → it retracts instead of covering text.
      const gutter = vw - (el.parentElement?.parentElement || section).getBoundingClientRect().right;
      const roomy = gutter >= 84;
      const smallCard = Math.min(210, vh * 0.28, (Math.max(gutter, 84) - 30) / 0.72);
      if (hintRef.current) {
        const free = r.bottom > cardBottom + 60 && (variant === 'cyber' || r.top < 170);
        hintRef.current.style.opacity = free ? 1 : 0;
        hintRef.current.style.visibility = free ? 'visible' : 'hidden';
      }
      const holderY = big ? 92 : roomy ? 84 : -smallCard - 160;                 // holder centre, below the 66px navbar
      const strapPx = big ? 120 : 50;                // visible strap length
      const card = big ? bigCard : smallCard;
      const cardTop = frac(holderY + strapPx, vh);
      return {
        reached,
        anchor: big ? (r.left + r.width / 2) / vw : (vw - Math.max(gutter, 84) / 2 + 3) / vw,
        size: card / vh,
        strap: Math.min(1, Math.max(0, (cardTop - 0.12) / 0.3)),
        top: frac(holderY, vh),
        op: big || roomy ? 1 : 0,
      };
    };
    const tick = () => {
      raf = 0;
      const t = target();
      if (t.reached !== isShown) { isShown = t.reached; setShown(isShown); if (isShown) Object.assign(cur, t); }
      if (first) { Object.assign(cur, t); first = false; }
      let moving = false;
      ['anchor', 'size', 'strap', 'top', 'op'].forEach((k) => {
        const d = t[k] - cur[k];
        if (Math.abs(d) > 0.0007) { cur[k] += d * 0.16; moving = true; } else cur[k] = t[k];
      });
      setGeo({ anchor: cur.anchor, size: cur.size, strap: cur.strap, top: cur.top, op: cur.op });
      if (moving) raf = requestAnimationFrame(tick);
    };
    const kick = () => { if (!raf) raf = requestAnimationFrame(tick); };
    kick();
    window.addEventListener('scroll', kick, { passive: true });
    window.addEventListener('resize', kick);
    const ro = new ResizeObserver(kick); ro.observe(document.body);
    return () => { cancelAnimationFrame(raf); ro.disconnect(); window.removeEventListener('scroll', kick); window.removeEventListener('resize', kick); };
  }, [wide]);

  const name = hero.name || 'Shivakumar Bommineni';
  const title = hero.title ?? 'Full Stack Developer';
  const list = (skills.length ? skills.map((s) => s.name) : ['React.js', 'Next.js', 'Node.js', 'PostgreSQL', 'TypeScript', 'Socket.io', 'Docker', 'AWS']);
  const key = `${name}|${title}|${variant}|${list.slice(0, 8).join(',')}`;

  useEffect(() => {
    if (!near) return undefined;
    let dead = false;
    const accent = variant === 'cyber' ? '#00e5ff' : '#6366f1';
    const accent2 = variant === 'cyber' ? '#8affff' : '#a5b4fc';
    const ink = variant === 'cyber' ? '#04141a' : '#ffffff';
    paintCards({ name, title, skills: list, accent, accent2, ink, location: 'Hyderabad, IN' }).then((f) => { if (!dead) setFaces(f); }).catch(() => {});
    return () => { dead = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [near, key]);

  const common = {
    frontImage: faces?.front, backImage: faces?.back,
    strapImage: faces?.strap, strapColor: variant === 'cyber' ? '#00b8cc' : '#6366f1',
    strapWidth: 0.7, metal: variant === 'cyber' ? 'graphite' : 'silver',
    finish: variant === 'cyber' ? 'holographic' : 'glossy', cornerRadius: 0.35, breeze: 0, intro: false, damping: 0.4,
  };

  if (broken) {
    return (
      <div className={className} style={{ display: 'grid', placeItems: 'center', padding: '1.5rem 0', ...style }}>
        <img src={faces?.front} alt={`${name}, ${title}: ID card`} style={{ width: 'min(260px, 70vw)', borderRadius: 20, boxShadow: '0 20px 50px rgba(2,6,23,.35)' }} />
      </div>
    );
  }

  // Desktop: an empty placeholder reserves the middle column of the About section; the card itself lives
  // in a fixed full-screen layer above the page (clicks pass through everywhere except on the card).
  if (wide) {
    return (
      <>
        <div ref={ref} className={`hb3d-slot ${className}`}
          style={{ display: 'flow-root', position: 'relative', width: '100%', minHeight: 'min(580px, 72vh)', ...style }}>
          <Hint contact={contact} variant={variant} hintRef={hintRef} under={variant !== 'cyber'} />
        </div>
        {faces && shown && createPortal(
          <div className="hb3d-layer" aria-label="Draggable 3D ID badge: drag it, or click to flip"
            style={{ position: 'fixed', inset: 0, zIndex: 60, pointerEvents: 'none', opacity: geo.op }}>
            <ErrorBoundary fallback={null} onError={() => setBroken(true)}>
              <Suspense fallback={null}>
                <Lanyard {...common} overlay anchor={geo.anchor} size={geo.size} strapLength={geo.strap} anchorTop={geo.top} />
              </Suspense>
            </ErrorBoundary>
          </div>,
          document.body
        )}
      </>
    );
  }

  // Phones / tablets: contained in the page flow so it never covers the text.
  return (
    <div ref={ref} className={`hb3d ${className}`} aria-label="Draggable 3D ID badge: drag it, or click to flip"
      style={{ position: 'relative', left: '50%', transform: 'translateX(-50%)', width: 'min(520px, 100vw)', height: 'clamp(460px, 110vw, 600px)', ...style }}>
      {faces && (
        <ErrorBoundary fallback={null} onError={() => setBroken(true)}>
          <Suspense fallback={null}>
            <Lanyard {...common} size={0.6} strapLength={0.38} style={{ touchAction: 'pan-y' }} />
          </Suspense>
        </ErrorBoundary>
      )}
    </div>
  );
}
