const CSS = `
.erf{display:block;width:100%;max-width:220px;height:auto;margin:0 auto 14px;overflow:visible}
.erf *{transform-box:fill-box;transform-origin:center}
.erf-bot{animation:erfFloat 3.6s ease-in-out infinite}
.erf-shadow{animation:erfShadow 3.6s ease-in-out infinite}
.erf-head{transform-origin:50% 100%;animation:erfTilt 3.6s ease-in-out infinite}
.erf-eyes{animation:erfBlink 4.2s infinite}
.erf-lamp{animation:erfLamp 1.1s steps(2,jump-none) infinite}
.erf-arm{transform-origin:85% 8%;animation:erfWave 1.8s ease-in-out infinite}
.erf-plug{transform-origin:0% 50%;animation:erfSwing 2.4s ease-in-out infinite}
.erf-spark{opacity:0;animation:erfSpark 1.6s ease-out infinite}
.erf-spark:nth-of-type(2){animation-delay:.25s}.erf-spark:nth-of-type(3){animation-delay:.5s}
.erf-wave{animation:erfFade 2.1s ease-in-out infinite}
.erf-wave:nth-of-type(2){animation-delay:.25s}.erf-wave:nth-of-type(3){animation-delay:.5s}
.erf-spin{animation:erfSpin 2.6s linear infinite}
@keyframes erfFloat{50%{transform:translateY(-7px)}}
@keyframes erfShadow{50%{transform:scaleX(.82);opacity:.1}}
@keyframes erfTilt{0%,100%{transform:rotate(-5deg)}50%{transform:rotate(4deg)}}
@keyframes erfBlink{0%,44%,50%,100%{transform:scaleY(1)}47%{transform:scaleY(.1)}}
@keyframes erfLamp{0%{opacity:1}100%{opacity:.25}}
@keyframes erfWave{0%,100%{transform:rotate(-8deg)}50%{transform:rotate(16deg)}}
@keyframes erfSwing{0%,100%{transform:rotate(-7deg)}50%{transform:rotate(9deg)}}
@keyframes erfSpark{0%{opacity:0;transform:scale(.3)}25%{opacity:1;transform:scale(1.15)}60%,100%{opacity:0;transform:scale(.7)}}
@keyframes erfFade{0%,100%{opacity:.18}50%{opacity:1}}
@keyframes erfSpin{to{transform:rotate(360deg)}}
@media (prefers-reduced-motion:reduce){.erf *{animation:none!important}.erf-spark{opacity:1}}
`;

const LINE = { fill: 'none', strokeWidth: 4, strokeLinecap: 'round', strokeLinejoin: 'round' };

/**
 * The animated robot of the error screens.
 *   broken   something failed: crossed eyes, a pulled plug and sparks
 *   offline  the server cannot be reached: it is looking for a signal
 *   update   a new version of the site is there
 * No hooks, theme or stylesheet needed, so it also works when everything else failed.
 */
export default function ErrorFigure({ kind = 'broken' }) {
  const tone = { broken: '#ef4444', offline: '#f59e0b', update: '#3b82f6' }[kind];
  return (
    <svg className="erf" viewBox="0 0 240 180" aria-hidden="true" focusable="false">
      <style>{CSS}</style>
      <ellipse className="erf-shadow" cx="104" cy="170" rx="46" ry="6" fill="#64748b" opacity=".28" />
      <g className="erf-bot">
        {/* legs, body, arms */}
        <path d="M90 142v14M118 142v14" stroke="#475569" {...LINE} strokeWidth="9" />
        <path className="erf-arm" d="M70 106 Q50 106 48 86" stroke="#64748b" {...LINE} strokeWidth="9" />
        <path d="M138 106 Q154 110 152 126" stroke="#64748b" {...LINE} strokeWidth="9" />
        <rect x="68" y="92" width="72" height="54" rx="16" fill="#2563eb" />
        <rect x="68" y="92" width="72" height="24" rx="12" fill="#fff" opacity=".12" />
        <rect x="84" y="108" width="40" height="22" rx="7" fill="#0b1224" />
        <path d={kind === 'broken' ? 'M89 119h7l4-6 6 12 4-6h9' : 'M90 119h28'} stroke={tone} {...LINE} strokeWidth="2.5" />
        {/* head */}
        <g className="erf-head">
          <path d="M104 34v-12" stroke="#64748b" {...LINE} />
          <circle className="erf-lamp" cx="104" cy="18" r="6" fill={tone} />
          <rect x="54" y="52" width="100" height="22" rx="9" fill="#475569" />
          <rect x="62" y="34" width="84" height="56" rx="20" fill="#7c3aed" />
          <rect x="71" y="43" width="66" height="38" rx="13" fill="#0b1224" />
          <g className="erf-eyes">
            {kind === 'broken'
              ? <path d="M84 54l9 9M93 54l-9 9M115 54l9 9M124 54l-9 9" stroke="#f8fafc" {...LINE} strokeWidth="3.5" />
              : <><circle cx="89" cy="58" r="5.5" fill="#f8fafc" /><circle cx="119" cy="58" r="5.5" fill="#f8fafc" /></>}
          </g>
          <path d={kind === 'update' ? 'M97 70q7 5 14 0' : 'M97 73q7-5 14 0'} stroke="#f8fafc" {...LINE} strokeWidth="3" />
        </g>
      </g>
      {kind === 'broken' && (
        <>
          <g className="erf-plug">
            <path d="M152 132q14 22 30 8" stroke="#64748b" {...LINE} />
            <rect x="180" y="129" width="16" height="16" rx="4" fill="#475569" />
            <path d="M196 133h7M196 141h7" stroke="#94a3b8" {...LINE} strokeWidth="3" />
          </g>
          <rect x="222" y="122" width="14" height="30" rx="4" fill="#475569" />
          <g stroke="#f59e0b" {...LINE} strokeWidth="3">
            <path className="erf-spark" d="M212 120l-3-10" /><path className="erf-spark" d="M214 137h-5" /><path className="erf-spark" d="M212 154l-3 10" />
          </g>
        </>
      )}
      {kind === 'offline' && (
        <g stroke={tone} {...LINE}>
          <path className="erf-wave" d="M180 62q8-8 16 0" /><path className="erf-wave" d="M172 50q16-15 32 0" /><path className="erf-wave" d="M164 38q24-22 48 0" />
          <path d="M188 74h.01" strokeWidth="7" />
        </g>
      )}
      {kind === 'update' && (
        <g className="erf-spin" stroke={tone} {...LINE}><path d="M210 60a22 22 0 1 1-7-16" /><path d="M204 32v13h-13" /></g>
      )}
    </svg>
  );
}
