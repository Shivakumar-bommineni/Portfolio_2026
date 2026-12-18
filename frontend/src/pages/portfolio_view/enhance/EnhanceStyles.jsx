import React from "react";

export default function EnhanceStyles() {
  return (
    <style>{`
      /* ── About: id-badge column ── */
      .pf-about-grid-3 { grid-template-columns: 1fr 1fr; }
      .pf-about-badge { grid-column: 1 / -1; order: 3; min-width: 0; }
      @media (min-width: 960px) {
        .pf-about-grid-3 { grid-template-columns: 1fr minmax(280px, 320px) 1fr !important; gap: 2rem !important; align-items: center !important; }
        .pf-about-grid-3 .pf-about-mini-stats { grid-template-columns: 1fr 1fr; gap: .6rem; }
        .pf-about-head { text-align: left !important; max-width: calc((100% - 320px - 4rem) / 2) !important; margin-left: 0 !important; margin-right: auto !important; }
        .pf-about-head .sec-sub { margin-left: 0 !important; margin-right: 0 !important; }
        .pf-about-badge { grid-column: auto; order: 0; align-self: stretch; }
      }
      @media (max-width: 959px) { .pf-about-badge { order: 0; } .pf-about-grid-3 { grid-template-columns: 1fr !important; } }

      /* ── floating capsule header + sliding pill ── */
      .p-nav-inner { transition: padding .35s ease, gap .35s ease; }
      .pf-capsule .p-nav-inner { padding: 0 1.1rem !important; max-width: none !important; gap: 1.25rem; }
      .p-nav-links { position: relative; display: flex; align-items: center; gap: .15rem !important; }
      .pf-nav-pill { position: absolute; left: 0; top: 50%; height: 36px; margin-top: -18px; border-radius: 99px; opacity: 0; pointer-events: none;
        background: linear-gradient(135deg, var(--primary), var(--accent, #7c3aed)); box-shadow: 0 6px 18px -6px var(--primary);
        transition: transform .38s cubic-bezier(.3,1.3,.5,1), width .38s cubic-bezier(.3,1.3,.5,1), opacity .2s; }
      .p-nav-links .nav-link-underline { position: relative; z-index: 1; }
      .p-nav-links .nav-link-underline::after { display: none !important; }
      .p-nav-links .nav-link-underline.is-active { color: var(--text) !important; }
      .p-nav-links .nav-link-underline.pf-pill-on, .p-nav-links .nav-link-underline.is-active.pf-pill-on, .p-nav-links .nav-link-underline.pf-pill-on:hover { color: #fff !important; }
      .pf-nav-resume { border: 0; cursor: pointer; font: inherit; font-weight: 700; font-size: .82rem; color: #fff; padding: .55rem 1.05rem; border-radius: 99px;
        background: linear-gradient(135deg, var(--primary), var(--accent, #7c3aed)); box-shadow: 0 6px 18px -8px var(--primary); transition: transform .2s ease, box-shadow .2s ease; }
      .pf-nav-resume:hover { transform: translateY(-1px); box-shadow: 0 10px 22px -8px var(--primary); }

      /* ── scroll progress ── */
      #pf-progress {
        position: fixed; top: 0; left: 0; right: 0; height: 2px; z-index: 200;
        background: var(--grad);
        transform-origin: 0 50%; transform: scaleX(0); will-change: transform;
      }

      /* ── reveal on scroll ── */
      .pf-reveal-item { opacity: 0; transform: translateY(14px);
        transition: opacity .5s var(--ease-out) var(--d,0ms),
                    transform .5s var(--ease-out) var(--d,0ms); }
      .pf-reveal-item.pf-in { opacity: 1; }
      .pf-reveal-item.pf-in:not(.proj-card-v2):not(.pf-tilt) { transform: none; }

      /* ── nav scroll-spy ── */
      .p-nav-links .nav-link-underline.is-active { color: var(--primary) !important; }
      .p-nav-links .nav-link-underline.is-active::after { transform: scaleX(1) !important; }

      /* ── cursor spotlight + tilt on cards ── */
      .skill-card-v2, .proj-card-v2, .highlight-card-v2, .pf-spot { position: relative; }
      .skill-card-v2::after, .proj-card-v2::after, .highlight-card-v2::after, .pf-spot::after {
        content: ""; position: absolute; inset: 0; border-radius: inherit; pointer-events: none;
        opacity: 0; transition: opacity .3s;
        background: radial-gradient(360px circle at var(--mx,50%) var(--my,50%), color-mix(in srgb, var(--primary) 16%, transparent), transparent 60%);
      }
      .skill-card-v2:hover::after, .proj-card-v2:hover::after, .highlight-card-v2:hover::after, .pf-spot:hover::after { opacity: .65; }
      .proj-card-v2, .pf-tilt { transition: transform 220ms var(--ease-out), border-color 220ms ease, box-shadow 220ms var(--ease-out); }
      .proj-card-v2:hover { transform: translateY(-4px) !important; }

      /* ── section atmosphere ── */
      .pf-aurora { position: absolute; inset: 0; overflow: hidden; pointer-events: none; z-index: 0; }
      .pf-aurora i { position: absolute; border-radius: 50%; filter: blur(90px); opacity: .10; animation: pfAurora 22s ease-in-out infinite; }
      .pf-aurora i:nth-child(1){ width: 380px; height: 380px; background: var(--primary); top: -80px; left: 8%; }
      .pf-aurora i:nth-child(2){ width: 320px; height: 320px; background: var(--accent); bottom: -60px; right: 10%; animation-delay: -6s; }
      @keyframes pfAurora { 0%,100%{ transform: translate(0,0) scale(1);} 50%{ transform: translate(40px,-30px) scale(1.15);} }

      .sec-title { color: var(--text); letter-spacing: -0.03em; }
      .sec-tag { position: relative; font-family: var(--font-mono); letter-spacing: 0.08em; }

      /* ── hero extras ── */
      .pf-roles { display: inline-flex; align-items: center; gap: .5rem; font-family: var(--font-mono);
        font-size: .92rem; color: var(--text-sec); margin-bottom: 0; min-height: 1.6em; flex-wrap: wrap; }
      .pf-roles b { color: var(--primary); font-weight: 800; }
      .pf-roles .caret { width: 2px; height: 1.1em; background: var(--primary); animation: cursorBlink 1s infinite; }
      .hero-ctas .btn-primary { position: relative; overflow: hidden; }
      .hero-ctas .btn-primary::before { content:""; position:absolute; top:0; left:-120%; width:60%; height:100%;
        background: linear-gradient(105deg, transparent, rgba(255,255,255,.35), transparent); transform: skewX(-20deg); animation: pfShine 3.6s ease-in-out infinite; }
      @keyframes pfShine { 0%,55%{ left:-120%; } 100%{ left:160%; } }
      .pf-scroll-cue { position:absolute; bottom: 22px; left:50%; transform:translateX(-50%); width:24px; height:38px; border:2px solid var(--border);
        border-radius: 14px; opacity:.8; z-index:2; }
      .pf-scroll-cue::after { content:""; position:absolute; top:7px; left:50%; width:4px; height:8px; margin-left:-2px; border-radius:2px; background: var(--primary); animation: pfCue 1.8s infinite; }
      @keyframes pfCue { 0%{ opacity:0; transform: translateY(0);} 30%{opacity:1;} 100%{ opacity:0; transform: translateY(14px);} }

      /* ── marquee ── */
      .pf-marquee { position: relative; overflow: hidden; padding: 1.1rem 0; border-block: 1px solid var(--border); background: var(--bg-alt);
        mask-image: linear-gradient(90deg, transparent, #000 8%, #000 92%, transparent); -webkit-mask-image: linear-gradient(90deg, transparent, #000 8%, #000 92%, transparent); }
      .pf-marquee-track { display: flex; gap: .75rem; width: max-content; animation: pfMarquee 38s linear infinite; }
      .pf-marquee:hover .pf-marquee-track { animation-play-state: paused; }
      .pf-chip { display: inline-flex; align-items: center; gap: .5rem; padding: .5rem 1rem; border-radius: 999px; white-space: nowrap;
        background: var(--surface); border: 1px solid var(--border); font-size: .85rem; font-weight: 700; color: var(--text-sec); box-shadow: var(--shadow-sm); }
      .pf-chip span { font-size: 1.05rem; }
      @keyframes pfMarquee { to { transform: translateX(-50%); } }

      /* ── recruiter snapshot ── */
      .pf-snap { position: relative; padding: 4.5rem 0 3.5rem; background: var(--bg); overflow: hidden; }
      .pf-snap-card { position: relative; z-index: 1; display: grid; grid-template-columns: 1.15fr 1fr; gap: 2rem; padding: 2.25rem;
        background: var(--surface);
        border: 1px solid var(--border); border-radius: 20px; box-shadow: var(--shadow-lg); }
      .pf-snap-card::before { content:""; position:absolute; top:0; left:24px; right:24px; height:1px;
        background: linear-gradient(90deg, transparent, color-mix(in srgb, var(--primary) 45%, transparent), transparent); pointer-events:none; }
      .pf-snap h2 { font-size: clamp(1.35rem, 2.5vw, 1.85rem); font-weight: 800; letter-spacing: -0.025em; line-height: 1.25; margin: .4rem 0 .7rem; color: var(--text); }
      .pf-snap-sub { color: var(--text-sec); line-height: 1.7; font-size: .95rem; margin-bottom: 1.35rem; }
      .pf-snap-eyebrow { display:inline-flex; gap:.45rem; align-items:center; font-family: var(--font-mono); font-size:.72rem; font-weight:700; letter-spacing:.08em; text-transform:uppercase; color: var(--primary); }
      .pf-facts { display: grid; grid-template-columns: repeat(2, minmax(0,1fr)); gap: .75rem; margin-bottom: 1.4rem; }
      .pf-fact { padding: .75rem .9rem; border-radius: 12px; background: var(--surface-alt); border: 1px solid var(--border); min-width: 0; }
      .pf-fact small { display:block; font-size:.68rem; font-weight:700; letter-spacing:.08em; text-transform:uppercase; color: var(--text-muted); margin-bottom:.2rem; }
      .pf-fact strong { font-size:.88rem; color: var(--text); font-weight: 600; overflow-wrap: anywhere; }
      .pf-snap-ctas { display:flex; gap:.65rem; flex-wrap:wrap; }
      .pf-btn { display:inline-flex; align-items:center; gap:.5rem; padding:.65rem 1.15rem; border-radius:10px; font-weight:600; font-size:.86rem;
        text-decoration:none; border:1px solid var(--border); color: var(--text); background: var(--surface); transition: transform 180ms var(--ease-out), box-shadow 180ms ease, border-color 180ms ease; }
      .pf-btn:hover { transform: translateY(-1px); border-color: color-mix(in srgb, var(--primary) 50%, var(--border)); box-shadow: var(--shadow-sm); }
      .pf-btn.primary { background: var(--primary); color:#fff; border-color: transparent; box-shadow: 0 4px 14px -4px color-mix(in srgb, var(--primary) 55%, transparent); }
      .pf-btn.primary:hover { background: var(--primary-dk); border-color: transparent; }
      .pf-snap-right { display:flex; flex-direction:column; gap:.9rem; height:100%; }
      .pf-metrics { flex:1; display:grid; grid-template-columns: repeat(2, minmax(0,1fr)); grid-auto-rows: 1fr; gap:.9rem; }
      .pf-metric { padding: 1.15rem 1.25rem; border-radius: 14px; background: var(--grad-soft); border:1px solid color-mix(in srgb, var(--primary) 16%, var(--border)); text-align:left; font-variant-numeric: tabular-nums; display:flex; flex-direction:column; justify-content:center; }
      .pf-metric b { display:block; font-family: var(--font-display); font-size: clamp(1.75rem, 3.2vw, 2.25rem); font-weight: 800; letter-spacing:-0.03em; line-height:1.05;
        background: var(--grad); -webkit-background-clip:text; background-clip:text; -webkit-text-fill-color: transparent; margin-bottom: .25rem; }
      .pf-metric span { font-size:.78rem; font-weight:600; color: var(--text-sec); }
      .pf-focus-box { padding: .95rem 1.1rem; border-radius: 14px; background: var(--surface-alt); border: 1px solid var(--border); }
      .pf-focus-box small { display:block; font-size:.68rem; font-weight:700; letter-spacing:.08em; text-transform:uppercase; color: var(--text-muted); margin-bottom:.5rem; }
      .pf-focus-items { display:flex; flex-wrap:wrap; gap:.45rem; }
      .pf-focus-items span { font-size:.75rem; font-weight:600; color: var(--text); padding:.28rem .65rem; border-radius:8px; background: var(--surface); border:1px solid var(--border); }
      .pf-stack-row { grid-column: 1 / -1; display:flex; flex-wrap:wrap; gap:.45rem; align-items:center; padding-top:.25rem; }
      .pf-stack-row small { font-size:.7rem; font-weight:800; letter-spacing:.08em; text-transform:uppercase; color: var(--text-muted); margin-right:.35rem; }
      .pf-tag { padding:.25rem .65rem; border-radius:8px; font-size:.75rem; font-weight:700; background: var(--primary-lt); color: var(--primary); }

      /* ── architecture ── */
      .pf-arch { position: relative; padding: 5rem 0; background: var(--bg-alt); overflow: hidden; }
      .pf-arch-grid { position: relative; z-index:1; display:grid; grid-template-columns: repeat(4, minmax(0,1fr)); gap: 1.1rem; }
      .pf-layer { position: relative; padding: 1.4rem 1.2rem 1.2rem; border-radius: 18px; background: var(--surface); border:1px solid var(--border); box-shadow: var(--shadow-sm);
        transition: transform .3s, box-shadow .3s, border-color .3s; }
      .pf-layer:hover { transform: translateY(-6px); box-shadow: var(--shadow-lg); border-color: var(--lc); }
      .pf-layer-num { position:absolute; top:-12px; left:1.1rem; padding:.15rem .6rem; border-radius:999px; font-size:.68rem; font-weight:900; letter-spacing:.1em; color:#fff; background: var(--lc); }
      .pf-layer-ico { width:44px; height:44px; border-radius:12px; display:grid; place-items:center; font-size:1.35rem; margin-bottom:.8rem;
        background: color-mix(in srgb, var(--lc) 14%, transparent); border:1px solid color-mix(in srgb, var(--lc) 35%, transparent); }
      .pf-layer h3 { font-size:1.02rem; font-weight:900; margin-bottom:.25rem; color: var(--text); }
      .pf-layer p { font-size:.82rem; color: var(--text-sec); line-height:1.6; margin-bottom:.8rem; }
      .pf-layer ul { list-style:none; padding:0; margin:0; display:flex; flex-wrap:wrap; gap:.35rem; }
      .pf-layer li { padding:.18rem .55rem; font-size:.72rem; font-weight:700; border-radius:7px; background: var(--surface-alt); border:1px solid var(--border); color: var(--text-sec); }
      .pf-flow { position:relative; z-index:1; height: 2px; margin: 2.2rem 4% 0; background: repeating-linear-gradient(90deg, var(--border) 0 8px, transparent 8px 16px); }
      .pf-flow::after { content:""; position:absolute; top:-4px; left:0; width:10px; height:10px; border-radius:50%; background: var(--primary); box-shadow: 0 0 14px var(--primary), 0 0 28px var(--accent); animation: pfPacket 4s ease-in-out infinite; }
      @keyframes pfPacket { 0%{ left:0; } 50%{ left: calc(100% - 10px); } 100%{ left:0; } }
      .pf-flow-labels { position:relative; z-index:1; display:flex; justify-content:space-between; margin: .6rem 4% 0; font-family: 'JetBrains Mono', ui-monospace, monospace; font-size:.72rem; color: var(--text-muted); }
      .pf-proof { position:relative; z-index:1; margin-top:2.2rem; display:grid; grid-template-columns: repeat(auto-fit, minmax(210px, 1fr)); gap:.8rem; }
      .pf-proof div { padding:.9rem 1rem; border-radius:14px; background: var(--surface); border:1px dashed var(--border); font-size:.83rem; color: var(--text-sec); line-height:1.55; }
      .pf-proof div strong { display:block; color: var(--text); font-size:.86rem; margin-bottom:.15rem; }

      /* ── navbar action alignment ── */
      .p-nav-actions { gap: .75rem; align-items: center; flex-shrink: 0; }
      .p-nav-actions .login-btn, .p-nav-actions .theme-btn { height: 40px; display: inline-flex; align-items: center; justify-content: center; white-space: nowrap; line-height: 1; }
      .p-nav-actions .login-btn { padding: 0 1.25rem; }
      .p-nav-actions .theme-btn { width: 40px; }
      .p-nav-links { gap: clamp(1rem, 2vw, 1.75rem); }

      /* ── responsive ── */
      @media (max-width: 1000px) { .pf-arch-grid { grid-template-columns: repeat(2, minmax(0,1fr)); } .pf-flow, .pf-flow-labels { display:none; } }
      @media (max-width: 860px) { .pf-snap-card { grid-template-columns: 1fr; padding: 1.4rem; } }
      @media (max-width: 560px) {
        .pf-arch-grid { grid-template-columns: 1fr; }
        .pf-facts { grid-template-columns: 1fr 1fr; }
        .pf-snap { padding: 3rem 0 2.5rem; } .pf-arch { padding: 3.25rem 0; }
        .pf-scroll-cue { display:none; }
        .pf-roles { font-size: .85rem; }
      }
      @media (max-width: 380px) { .pf-facts, .pf-metrics { grid-template-columns: 1fr; } }

      @media (prefers-reduced-motion: reduce) {
        .pf-reveal-item { opacity:1 !important; transform:none !important; filter:none !important; transition:none !important; }
        .pf-marquee-track, .pf-aurora i, .pf-flow::after, .pf-snap-card::before, .pf-scroll-cue::after, .hero-ctas .btn-primary::before { animation: none !important; }
        .proj-card-v2, .pf-tilt { transform: none !important; }
      }
    `}</style>
  );
}
