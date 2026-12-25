import { useMemo } from 'react';
import qrCode from '../utils/qrCode';

const QUIET = 4; // empty border that readers need

/** Always dark on white, in the dark theme too: many phone cameras cannot read it the other way round. */
export default function QrCode({ text, label }) {
  const grid = useMemo(() => { try { return qrCode(text); } catch { return null; } }, [text]);
  if (!grid) return null; // too long: the key below it still works
  const size = grid.length + QUIET * 2;
  const path = grid.map((row, r) => row.map((dark, c) => (dark ? `M${c + QUIET} ${r + QUIET}h1v1h-1z` : '')).join('')).join('');
  return (
    <svg className="safe-qr" viewBox={`0 0 ${size} ${size}`} role="img" aria-label={label} shapeRendering="crispEdges">
      <path fill="#fff" d={`M0 0h${size}v${size}H0z`} /><path fill="#000" d={path} />
    </svg>
  );
}
