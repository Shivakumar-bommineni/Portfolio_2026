import React from "react";

const bar = (x, y, w, h = 7, o = 0.22) => <rect x={x} y={y} width={w} height={h} rx={h / 2} fill="currentColor" opacity={o} />;
const card = (x, y, w, h, on) => <rect x={x} y={y} width={w} height={h} rx="9" className={on ? "ks-on" : "ks-card"} />;

/** Course cards with a play mark and a progress line. */
const Learning = () => [0, 1, 2].map((i) => (
  <g key={i} transform={`translate(${8 + i * 117} 12)`} className="ks-rise" style={{ "--k": i }}>
    {card(0, 0, 110, 126)}
    <rect x="10" y="10" width="90" height="54" rx="7" className="ks-soft" />
    <path d="M49 28v18l15-9z" className="ks-fill" />
    {bar(10, 76, 72)}{bar(10, 90, 48, 6, 0.14)}
    {bar(10, 109, 90, 6, 0.14)}<rect x="10" y="109" width={[90, 58, 26][i]} height="6" rx="3" className="ks-fill ks-grow" />
  </g>
));

/** Month calendar with marked days, next to a list of people. */
const People = () => (
  <>
    <g transform="translate(8 12)">{card(0, 0, 196, 126)}{bar(14, 13, 62)}
      {Array.from({ length: 28 }, (_, i) => <rect key={i} x={14 + (i % 7) * 24.5} y={32 + Math.floor(i / 7) * 22} width="19" height="16" rx="5" className={i % 7 > 4 ? "ks-soft" : i === 17 ? "ks-warn ks-pop" : i < 23 ? "ks-fill ks-pop" : "ks-soft"} style={{ "--k": i * 0.35 }} />)}
    </g>
    <g transform="translate(214 12)">{card(0, 0, 138, 126)}
      {[0, 1, 2].map((i) => <g key={i} transform={`translate(13 ${15 + i * 37})`} className="ks-rise" style={{ "--k": i + 1 }}><circle cx="13" cy="11" r="13" className="ks-soft" /><circle cx="13" cy="7.500" r="4" className="ks-fill" /><path d="M5.500 19a7.500 6.500 0 0 1 15 0" className="ks-fill" />{bar(36, 2, 70)}{bar(36, 15, 44, 6, 0.14)}</g>)}
    </g>
  </>
);

/** Hiring board: one candidate card moves to the next stage. */
const Hiring = () => (
  <>
    {[3, 2, 1].map((n, i) => (
      <g key={i} transform={`translate(${8 + i * 117} 12)`}>{card(0, 0, 110, 126)}{bar(11, 12, 46)}
        {Array.from({ length: n }, (_, k) => <g key={k} transform={`translate(9 ${30 + k * 31})`} className="ks-rise" style={{ "--k": i + k }}><rect width="92" height="25" rx="7" className="ks-soft" /><circle cx="14" cy="12.500" r="6" className="ks-fill" />{bar(27, 9.5, 50, 6, 0.26)}</g>)}
      </g>
    ))}
    <g className="ks-move"><rect x="134" y="104" width="92" height="25" rx="7" className="ks-fill" /><circle cx="148" cy="116.500" r="6" fill="#fff" /><rect x="161" y="113.500" width="50" height="6" rx="3" fill="#fff" opacity=".8" /></g>
  </>
);

/** XR/VR headset with signal, next to a safety checklist. */
const Headset = () => (
  <>
    <g transform="translate(8 12)">{card(0, 0, 150, 126)}
      <path d="M31 62c0-30 88-30 88 0" className="ks-line" />
      <rect x="25" y="58" width="100" height="46" rx="18" className="ks-fill" />
      <circle cx="53" cy="80" r="11" fill="#fff" opacity=".9" /><circle cx="97" cy="80" r="11" fill="#fff" opacity=".9" />
      {[10, 19].map((r, i) => <path key={r} d={`M${75 - r} ${38 - r * 0.4}a${r * 1.4} ${r * 1.4} 0 0 1 ${r * 2} 0`} className="ks-line ks-wave" style={{ "--k": i }} />)}
    </g>
    <g transform="translate(168 12)">{card(0, 0, 184, 126)}
      {[0, 1, 2].map((i) => <g key={i} transform={`translate(14 ${15 + i * 36})`} className="ks-rise" style={{ "--k": i * 1.6 }}><rect width="24" height="24" rx="8" className="ks-fill" /><path d="m7 12.500 3.500 3.500 7-7.500" fill="none" stroke="#fff" strokeWidth="2.600" strokeLinecap="round" strokeLinejoin="round" />{bar(36, 3, [112, 84, 98][i])}{bar(36, 16, [70, 96, 52][i], 6, 0.14)}</g>)}
    </g>
  </>
);

/** Any other project: screen, API and database with data moving between them. */
const Stack = () => (
  <>
    <path d="M112 75h32M216 75h32" className="ks-line ks-flow" />
    <g transform="translate(8 25)">{card(0, 0, 104, 100)}{bar(12, 13, 40)}<rect x="12" y="32" width="80" height="30" rx="7" className="ks-soft" /><rect x="12" y="72" width="44" height="15" rx="7.500" className="ks-fill" /></g>
    <g transform="translate(144 25)">{card(0, 0, 72, 100)}{[0, 1, 2].map((i) => <g key={i} transform={`translate(11 ${13 + i * 27})`}><rect width="50" height="20" rx="6" className="ks-soft" /><circle cx="11" cy="10" r="3.500" className="ks-fill ks-blink" style={{ "--k": i }} /></g>)}</g>
    <g transform="translate(248 25)">{card(0, 0, 104, 100)}<path d="M26 30v40c0 7 12 12 26 12s26-5 26-12V30M26 50c0 7 12 12 26 12s26-5 26-12" className="ks-line" /><ellipse cx="52" cy="30" rx="26" ry="11" className="ks-fill" /></g>
  </>
);

const KINDS = [
  [/\besh\b|safety/i, Headset],
  [/learning|lms|training/i, Learning],
  [/hrmis|hris|human resource|visitor/i, People],
  [/\bats\b|applicant|recruit/i, Hiring],
];

/** A small drawing of what kind of system the project is. Shapes only: it never shows made-up figures. */
export default function ProjectSketch({ title = "" }) {
  const Art = KINDS.find(([re]) => re.test(title))?.[1] || Stack;
  return <svg className="ks" viewBox="0 0 360 150" aria-hidden="true"><Art /></svg>;
}
