import React from "react";

export default function ClassicBaseStyles() {
  return (
    <style>{`
      @keyframes blobFloat {
        0%,100%{ transform:translate(0,0) scale(1); }
        33%{ transform:translate(40px,-40px) scale(1.08); }
        66%{ transform:translate(-30px,25px) scale(.94); }
      }
      @keyframes avatarRing {
        0%,100%{ box-shadow:0 0 0 6px var(--primary-lt),0 0 0 12px rgba(37,99,235,.08); }
        50%{ box-shadow:0 0 0 10px var(--primary-lt),0 0 0 20px rgba(37,99,235,.04); }
      }
      @keyframes badgePulse {
        0%,100%{ opacity:1; transform:scale(1); }
        50%{ opacity:.7; transform:scale(.9); }
      }
      @keyframes slideInLeft  { from{opacity:0;transform:translateX(-30px)} to{opacity:1;transform:translateX(0)} }
      @keyframes slideInRight { from{opacity:0;transform:translateX(30px)}  to{opacity:1;transform:translateX(0)} }
      @keyframes countUp      { from{opacity:0;transform:translateY(20px)} to{opacity:1;transform:translateY(0)} }
      .skill-card-v2, .proj-card-v2, .highlight-card-v2 {
        transition: transform 220ms var(--ease-out), border-color 220ms ease, box-shadow 220ms var(--ease-out);
      }
      .skill-card-v2:hover {
        transform: translateY(-3px);
        border-color: color-mix(in srgb, var(--primary) 40%, var(--border)) !important;
        box-shadow: var(--shadow) !important;
      }
      .proj-card-v2:hover {
        transform: translateY(-4px);
        border-color: color-mix(in srgb, var(--primary) 45%, var(--border)) !important;
        box-shadow: var(--shadow-lg) !important;
      }
      .proj-card-v2:hover .proj-top-bar { opacity: 1 !important; }
      .contact-link-item {
        transition: transform 200ms var(--ease-out), border-color 200ms ease, box-shadow 200ms ease;
      }
      .contact-link-item:hover {
        transform: translateX(4px) !important;
        border-color: color-mix(in srgb, var(--primary) 50%, var(--border)) !important;
        box-shadow: var(--shadow-sm);
      }
      .btn:active, .btn-hero-outline:active, .pf-btn:active, .login-btn:active, .theme-btn:active {
        transform: scale(0.97) !important;
      }
      
      .nav-link-underline { position: relative; display: inline-block; }
      .nav-link-underline::after {
        content: ''; position: absolute; width: 100%; transform: scaleX(0);
        height: 2.5px; bottom: -2px; left: 0; background: var(--primary);
        transform-origin: bottom right; transition: transform 0.3s cubic-bezier(0.23, 1, 0.32, 1);
        border-radius: 4px;
      }
      .nav-link-underline:hover { color: var(--primary) !important; }
      .nav-link-underline:hover::after { transform: scaleX(1); transform-origin: bottom left; }

      .p-mobile-menu-btn {
        display: none !important;
      }
      @media (max-width: 900px) {
        .p-mobile-menu-btn {
          display: flex !important;
        }
      }

      /* ── Portfolio Layout (Desktop Base & Responsive) ── */
      .pf-skills-subgrid {
        display: flex;
        flex-wrap: wrap;
        gap: 1rem;
      }
      .pf-skills-subgrid > .skill-card-v2 {
        flex: 1 1 225px;
        min-width: 195px;
      }
      .pf-projects-grid {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(330px, 1fr));
        gap: 1.5rem;
      }
      .pf-contact-grid {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 3rem;
        align-items: start;
      }

      @media (max-width: 900px) {
        .pf-contact-grid {
          grid-template-columns: 1fr !important;
          gap: 2rem !important;
        }
      }

      .btn-hero-outline:hover { border-color:var(--primary)!important; background:var(--primary-lt)!important; color:var(--primary)!important; }
      .highlight-card-v2:hover { border-color:var(--primary)!important; transform:translateY(-3px)!important; }

      /* ── Traveling Edge Progress Bar & Shimmer Motion ── */
      @keyframes edgeBeamSpin {
        0%   { transform: rotate(0deg); }
        100% { transform: rotate(360deg); }
      }
      @keyframes progressShimmer {
        0%   { transform: translateX(-100%); }
        100% { transform: translateX(250%); }
      }

      .edge-beam-card {
        position: relative;
        overflow: hidden;
        isolation: isolate;
      }

      .card-border-beam {
        display: none;
      }

      .progress-shimmer-highlight {
        position: absolute;
        inset: 0;
        width: 60%;
        background: linear-gradient(
          90deg,
          transparent 0%,
          rgba(255, 255, 255, 0.75) 50%,
          transparent 100%
        );
        animation: progressShimmer 2.4s cubic-bezier(0.4, 0, 0.2, 1) infinite;
        pointer-events: none;
      }

      .skill-card-v2:hover .skill-icon-badge {
        transform: scale(1.1) rotate(4deg);
      }

      /* ── Experience Timeline Downward Flow ── */
      @keyframes timelineFlowDown {
        0% {
          transform: translateY(-100%);
          opacity: 0;
        }
        12% {
          opacity: 1;
        }
        88% {
          opacity: 1;
        }
        100% {
          transform: translateY(420%);
          opacity: 0;
        }
      }

      @keyframes timelineNodePulse {
        0% {
          transform: scale(1);
          opacity: 0.55;
        }
        70% {
          transform: scale(1.45);
          opacity: 0;
        }
        100% {
          transform: scale(1.45);
          opacity: 0;
        }
      }

      .timeline-flow-beam {
        position: absolute;
        left: 0;
        right: 0;
        top: 0;
        height: 24%;
        border-radius: 99px;
        background: linear-gradient(
          180deg,
          transparent 0%,
          var(--primary) 40%,
          var(--accent) 80%,
          #ffffff 100%
        );
        box-shadow: 0 0 12px var(--primary);
        animation: timelineFlowDown 3.2s cubic-bezier(0.25, 0.46, 0.45, 0.94) infinite;
        will-change: transform, opacity;
        pointer-events: none;
      }

      .timeline-node {
        transition: transform 200ms cubic-bezier(0.23, 1, 0.32, 1);
      }

      .timeline-node-ring {
        position: absolute;
        inset: -3px;
        border-radius: 50%;
        border: 2px solid var(--primary);
        animation: timelineNodePulse 2.8s cubic-bezier(0.16, 1, 0.3, 1) infinite;
        pointer-events: none;
      }

      @media (hover: hover) and (pointer: fine) {
        .timeline-item:hover .timeline-node {
          transform: scale(1.08);
        }
      }

      /* ── Hero Centerpiece Animations ── */
      @keyframes sbCardFloat {
        0%, 100% {
          transform: translateY(0px) rotate(0deg);
        }
        50% {
          transform: translateY(-10px) rotate(1.2deg);
        }
      }

      @keyframes auraGlow {
        0%, 100% {
          opacity: 0.35;
          transform: scale(1);
          filter: blur(35px);
        }
        50% {
          opacity: 0.68;
          transform: scale(1.12);
          filter: blur(48px);
        }
      }

      @keyframes radarPulse {
        0% {
          transform: scale(0.95);
          box-shadow: 0 0 0 0 rgba(16, 185, 129, 0.75);
        }
        70% {
          transform: scale(1);
          box-shadow: 0 0 0 10px rgba(16, 185, 129, 0);
        }
        100% {
          transform: scale(0.95);
          box-shadow: 0 0 0 0 rgba(16, 185, 129, 0);
        }
      }

      @keyframes cursorBlink {
        0%, 100% { opacity: 1; }
        50% { opacity: 0; }
      }

      @keyframes badgeFloat1 {
        0%, 100% { transform: translateY(0px); }
        50% { transform: translateY(-7px); }
      }

      @keyframes badgeFloat2 {
        0%, 100% { transform: translateY(0px); }
        50% { transform: translateY(7px); }
      }

      .hero-grid-pattern {
        position: absolute;
        inset: 0;
        background-image: radial-gradient(color-mix(in srgb, var(--text) 14%, transparent) 1.2px, transparent 1.2px);
        background-size: 32px 32px;
        mask-image: radial-gradient(ellipse 80% 70% at 50% 40%, black 40%, transparent 85%);
        -webkit-mask-image: radial-gradient(ellipse 80% 70% at 50% 40%, black 40%, transparent 85%);
        pointer-events: none;
        opacity: 0.7;
      }




      @media (max-width: 900px) {
      }

      @media (max-width: 480px) {
      }

      @media (prefers-reduced-motion: reduce) {
        .card-border-beam::before,
        .progress-shimmer-highlight,
        .timeline-flow-beam,
        .timeline-node-ring {
          animation: none !important;
        }
      }
    `}</style>
  );
}
