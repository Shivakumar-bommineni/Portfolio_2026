import React from "react";

export default function CyberStyles() {
  return (
    <style>{`
      @import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@300;400;500;600;700;800;900&family=JetBrains+Mono:wght@400;500;600;700;800&display=swap');

      :root {
        --cyber-bg: #070b14;
        --cyber-card: rgba(15, 23, 42, 0.78);
        --cyber-card-border: rgba(99, 102, 241, 0.22);
        --cyber-red: #3b82f6;
        --cyber-red-bright: #60a5fa;
        --cyber-red-glow: rgba(59, 130, 246, 0.45);
        --cyber-indigo: #6366f1;
        --cyber-text: #f8fafc;
        --cyber-muted: #94a3b8;
        --cyber-mono: 'JetBrains Mono', monospace;
        --cyber-sans: 'Plus Jakarta Sans', -apple-system, sans-serif;
      }

      * {
        box-sizing: border-box;
      }

      html, body {
        max-width: 100vw;
        overflow-x: hidden;
        overflow-x: clip;
      }

      .cyber-root,
      [data-theme="light"] .cyber-root,
      [data-theme="dark"] .cyber-root {
        font-family: var(--cyber-sans);
        background-color: #070b14 !important;
        color: #f8fafc !important;
        min-height: 100vh;
        position: relative;
        max-width: 100vw;
        overflow-x: hidden;
        overflow-x: clip;
        -webkit-tap-highlight-color: transparent;
      }

      .cyber-root ::selection {
        background: #3b82f6;
        color: #ffffff;
      }

      /* Glowing Text & Boxes */
      .glow-text-red {
        text-shadow: 0 0 24px rgba(59, 130, 246, 0.5), 0 0 48px rgba(99, 102, 241, 0.25);
      }

      .glow-box-red {
        box-shadow: 0 12px 32px rgba(59, 130, 246, 0.18), inset 0 1px 0 rgba(255, 255, 255, 0.08);
      }

      /* Subtle Architectural Corner Hairlines */
      .cyber-corner-box {
        position: relative;
      }
      .cyber-corner-box::before,
      .cyber-corner-box::after {
        content: '';
        position: absolute;
        width: 10px;
        height: 10px;
        border-color: rgba(96, 165, 250, 0.45);
        pointer-events: none;
        z-index: 2;
        transition: all 0.28s cubic-bezier(0.16, 1, 0.3, 1);
      }
      .cyber-corner-box::before {
        top: -1px;
        left: -1px;
        border-top: 1.5px solid rgba(96, 165, 250, 0.5);
        border-left: 1.5px solid rgba(96, 165, 250, 0.5);
        border-top-left-radius: inherit;
      }
      .cyber-corner-box::after {
        bottom: -1px;
        right: -1px;
        border-bottom: 1.5px solid rgba(129, 140, 248, 0.5);
        border-right: 1.5px solid rgba(129, 140, 248, 0.5);
        border-bottom-right-radius: inherit;
      }
      .cyber-corner-box:hover::before {
        width: 16px;
        height: 16px;
        border-color: #60a5fa;
      }
      .cyber-corner-box:hover::after {
        width: 16px;
        height: 16px;
        border-color: #818cf8;
      }

      /* Glassmorphism */
      .cyber-glass {
        background: rgba(15, 23, 42, 0.72);
        backdrop-filter: blur(18px);
        -webkit-backdrop-filter: blur(18px);
        border: 1px solid rgba(148, 163, 184, 0.14);
        box-shadow: 0 8px 32px rgba(2, 6, 23, 0.4), inset 0 1px 0 rgba(255, 255, 255, 0.05);
      }

      .cyber-glass-red {
        background: linear-gradient(145deg, rgba(15, 23, 42, 0.86) 0%, rgba(11, 17, 32, 0.92) 100%);
        backdrop-filter: blur(20px);
        -webkit-backdrop-filter: blur(20px);
        border: 1px solid rgba(99, 102, 241, 0.22);
        box-shadow: 0 10px 30px rgba(2, 6, 23, 0.45), inset 0 1px 0 rgba(255, 255, 255, 0.06);
        transition: all 0.3s cubic-bezier(0.16, 1, 0.3, 1);
      }

      .cyber-glass-red:hover {
        border-color: rgba(59, 130, 246, 0.55);
        box-shadow: 0 18px 40px rgba(37, 99, 235, 0.18), inset 0 1px 0 rgba(255, 255, 255, 0.1);
      }

      /* Executive Primary Button */
      .cyber-btn-primary {
        background: linear-gradient(135deg, #2563eb 0%, #4f46e5 55%, #7c3aed 100%);
        color: #ffffff;
        font-weight: 700;
        letter-spacing: 0.4px;
        box-shadow: 0 8px 24px -4px rgba(59, 130, 246, 0.5), inset 0 1px 0 rgba(255, 255, 255, 0.25);
        transition: all 0.25s cubic-bezier(0.16, 1, 0.3, 1);
        position: relative;
        overflow: hidden;
      }

      .cyber-btn-primary::before {
        content: '';
        position: absolute;
        top: 0;
        left: -100%;
        width: 100%;
        height: 100%;
        background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.28), transparent);
        transition: 0.55s ease;
      }

      .cyber-btn-primary:hover {
        transform: translateY(-2px);
        box-shadow: 0 14px 32px -4px rgba(79, 70, 229, 0.65), inset 0 1px 0 rgba(255, 255, 255, 0.35);
      }

      .cyber-btn-primary:active {
        transform: scale(0.97);
      }

      .cyber-btn-primary:hover::before {
        left: 100%;
      }

      .cyber-btn-outline {
        background: rgba(15, 23, 42, 0.72);
        border: 1px solid rgba(148, 163, 184, 0.22);
        color: #f8fafc;
        transition: all 0.25s cubic-bezier(0.16, 1, 0.3, 1);
        backdrop-filter: blur(12px);
      }
      .cyber-btn-outline:hover {
        border-color: rgba(96, 165, 250, 0.65);
        color: #93c5fd;
        background: rgba(30, 41, 59, 0.85);
        box-shadow: 0 8px 24px rgba(59, 130, 246, 0.2);
        transform: translateY(-2px);
      }
      .cyber-btn-outline:active {
        transform: scale(0.97);
      }

      /* Grid Background with Subtle Cobalt Horizon Glow */
      .cyber-grid-bg {
        background-image: 
          radial-gradient(circle at 50% 18%, rgba(59, 130, 246, 0.14) 0%, rgba(99, 102, 241, 0.06) 35%, transparent 68%),
          linear-gradient(rgba(148, 163, 184, 0.03) 1px, transparent 1px),
          linear-gradient(90deg, rgba(148, 163, 184, 0.03) 1px, transparent 1px);
        background-size: 100% 100%, 48px 48px, 48px 48px;
      }

      /* Custom Obsidian Scrollbar */
      .cyber-root::-webkit-scrollbar {
        width: 6px;
      }
      .cyber-root::-webkit-scrollbar-track {
        background: #070b14;
      }
      .cyber-root::-webkit-scrollbar-thumb {
        background: #1e293b;
        border: 1px solid rgba(59, 130, 246, 0.35);
        border-radius: 4px;
      }
      .cyber-root::-webkit-scrollbar-thumb:hover {
        background: #3b82f6;
      }

      /* Mobile Responsive Tweaks & Performance Guards */
      @media (max-width: 768px) {
        .cyber-btn-primary, .cyber-btn-outline {
          padding: 12px 20px !important;
          font-size: 0.85rem !important;
        }

        .cyber-3d-card:hover {
          transform: none !important;
        }

        input, textarea, select {
          font-size: 16px !important; /* Prevents iOS auto-zoom */
        }
      }

      @media (max-width: 480px) {
        .cyber-corner-box::before, .cyber-corner-box::after {
          width: 6px;
          height: 6px;
        }
      }
    `}</style>
  );
}
