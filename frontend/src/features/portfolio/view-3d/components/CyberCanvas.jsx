import React, { useEffect, useRef } from "react";

export default function CyberCanvas() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    let animationFrameId;

    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    let centerX = width / 2;
    let centerY = height / 2;
    let targetCenterX = centerX;
    let targetCenterY = centerY;

    const onResize = () => {
      if (!canvas) return;
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
      centerX = width / 2;
      centerY = height / 2;
      targetCenterX = centerX;
      targetCenterY = centerY;
    };
    window.addEventListener("resize", onResize);

    // Interactive mouse parallax steering
    const onMouseMove = (e) => {
      const offsetX = (e.clientX - width / 2) * 0.12;
      const offsetY = (e.clientY - height / 2) * 0.12;
      targetCenterX = width / 2 + offsetX;
      targetCenterY = height / 2 + offsetY;
    };
    window.addEventListener("mousemove", onMouseMove, { passive: true });

    // Scroll-driven warp speed acceleration physics
    let lastScrollY = window.scrollY;
    let scrollVelocity = 0;

    const onScroll = () => {
      const currentScrollY = window.scrollY;
      const delta = currentScrollY - lastScrollY;
      lastScrollY = currentScrollY;

      // Accelerate forward or backward on scroll
      scrollVelocity += delta * 0.1;
      if (scrollVelocity > 16) scrollVelocity = 16;
      if (scrollVelocity < -16) scrollVelocity = -16;
    };
    window.addEventListener("scroll", onScroll, { passive: true });

    // 3D Starfield Particles
    const STAR_COUNT = Math.min(Math.floor(width / 7), 160);
    const MAX_DEPTH = 1500;
    const stars = [];

    const colors = [
      "#3b82f6", // Cobalt Blue
      "#6366f1", // Indigo
      "#38bdf8", // Sky Cyan
      "#ffffff", // Crisp White
      "#a78bfa", // Soft Violet
    ];

    for (let i = 0; i < STAR_COUNT; i++) {
      stars.push({
        x: (Math.random() - 0.5) * width * 2.2,
        y: (Math.random() - 0.5) * height * 2.2,
        z: Math.random() * MAX_DEPTH + 1,
        baseRadius: Math.random() * 1.6 + 0.7,
        color: colors[Math.floor(Math.random() * colors.length)],
        twinkle: Math.random() * Math.PI * 2,
        twinkleSpeed: Math.random() * 0.03 + 0.01,
      });
    }

    // Ambient floating dust motes
    const MOTE_COUNT = 32;
    const motes = [];
    for (let i = 0; i < MOTE_COUNT; i++) {
      motes.push({
        x: Math.random() * width,
        y: Math.random() * height,
        radius: Math.random() * 2.0 + 0.5,
        vx: (Math.random() - 0.5) * 0.35,
        vy: -(Math.random() * 0.5 + 0.15),
        alpha: Math.random() * 0.5 + 0.15,
        color: Math.random() > 0.45 ? "#60a5fa" : "#818cf8",
      });
    }

    // Subtle deep ambient nebulae clouds
    const nebulae = [
      { x: width * 0.25, y: height * 0.35, r: width * 0.4, angle: 0, speed: 0.001 },
      { x: width * 0.75, y: height * 0.65, r: width * 0.45, angle: Math.PI, speed: 0.0008 },
    ];

    const BASE_SPEED = 2.0;
    let currentSpeed = BASE_SPEED;

    const render = () => {
      try {
        ctx.clearRect(0, 0, width, height);

        // Smoothly steer center toward target (mouse parallax)
        centerX += (targetCenterX - centerX) * 0.05;
        centerY += (targetCenterY - centerY) * 0.05;

        // Smoothly dampen scroll velocity back to baseline cruising
        scrollVelocity *= 0.91;
        currentSpeed = BASE_SPEED + scrollVelocity;

        // ── 1. Subtle Ambient Nebula Glow ──
        for (let i = 0; i < nebulae.length; i++) {
          const neb = nebulae[i];
          if (!neb || neb.r <= 0) continue;
          neb.angle += neb.speed;
          const nx = neb.x + Math.cos(neb.angle) * 40;
          const ny = neb.y + Math.sin(neb.angle) * 40;
          const safeR = Math.max(10, neb.r);
          const grad = ctx.createRadialGradient(nx, ny, 0, nx, ny, safeR);
          grad.addColorStop(0, "rgba(59, 130, 246, 0.045)");
          grad.addColorStop(0.5, "rgba(99, 102, 241, 0.018)");
          grad.addColorStop(1, "transparent");
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(nx, ny, safeR, 0, Math.PI * 2);
          ctx.fill();
        }

        // ── 2. Ambient Floating Embers (Layer 1) ──
        for (let i = 0; i < motes.length; i++) {
          const m = motes[i];
          m.x += m.vx;
          m.y += m.vy - scrollVelocity * 0.12;

          if (m.y < -10) m.y = height + 10;
          if (m.y > height + 10) m.y = -10;
          if (m.x < -10) m.x = width + 10;
          if (m.x > width + 10) m.x = -10;

          const safeMoteR = Math.max(0.5, m.radius);
          ctx.save();
          ctx.beginPath();
          ctx.arc(m.x, m.y, safeMoteR, 0, Math.PI * 2);
          ctx.fillStyle = m.color;
          ctx.globalAlpha = Math.max(0.05, Math.min(1, m.alpha));
          ctx.shadowBlur = safeMoteR * 6;
          ctx.shadowColor = "#3b82f6";
          ctx.fill();
          ctx.restore();
        }

        // ── 3. 3D Space Starfield Warp (Layer 2) ──
        const focalLength = width * 0.65;
        const isWarping = Math.abs(currentSpeed) > 6;

        for (let i = 0; i < stars.length; i++) {
          const s = stars[i];
          const prevZ = s.z;

          s.z -= currentSpeed;
          s.twinkle += s.twinkleSpeed;

          if (s.z <= 1) {
            s.z = MAX_DEPTH;
            s.x = (Math.random() - 0.5) * width * 2.2;
            s.y = (Math.random() - 0.5) * height * 2.2;
            continue;
          } else if (s.z > MAX_DEPTH) {
            s.z = 2;
            s.x = (Math.random() - 0.5) * width * 2.2;
            s.y = (Math.random() - 0.5) * height * 2.2;
            continue;
          }

          const safeZ = Math.max(1, s.z);
          const k = focalLength / safeZ;
          const px = s.x * k + centerX;
          const py = s.y * k + centerY;

          if (px < -60 || px > width + 60 || py < -60 || py > height + 60) {
            continue;
          }

          const depthRatio = 1 - safeZ / MAX_DEPTH;
          const safeRadius = Math.max(0.2, Math.min(s.baseRadius * (k * 0.8) + 0.6, 5));
          const twinkleFactor = 0.85 + Math.sin(s.twinkle) * 0.15;
          const alpha = Math.min(1, Math.max(0.12, depthRatio * 1.2 * twinkleFactor));

          ctx.save();

          if (isWarping) {
            // Hyperspace Warp Streak when scrolling!
            const safePrevZ = Math.max(1, prevZ + (currentSpeed >= 0 ? currentSpeed * 1.5 : -15));
            const prevK = focalLength / safePrevZ;
            const prevPx = s.x * prevK + centerX;
            const prevPy = s.y * prevK + centerY;

            ctx.beginPath();
            ctx.moveTo(prevPx, prevPy);
            ctx.lineTo(px, py);
            ctx.strokeStyle = s.color;
            ctx.lineWidth = Math.min(safeRadius, 1.6);
            ctx.globalAlpha = Math.min(0.45, alpha * 0.6); // soft streaks: text stays readable
            ctx.shadowBlur = 12;
            ctx.shadowColor = "#3b82f6";
            ctx.stroke();
          } else {
            // Cruising star
            ctx.beginPath();
            ctx.arc(px, py, safeRadius, 0, Math.PI * 2);
            ctx.fillStyle = s.color;
            ctx.globalAlpha = alpha;
            ctx.shadowBlur = safeRadius * 7;
            ctx.shadowColor = s.color === "#ffffff" ? "rgba(255, 255, 255, 0.8)" : "#3b82f6";
            ctx.fill();

            if (depthRatio > 0.65) {
              ctx.beginPath();
              ctx.arc(px, py, Math.max(0.2, safeRadius * 0.45), 0, Math.PI * 2);
              ctx.fillStyle = "#ffffff";
              ctx.globalAlpha = 0.9;
              ctx.fill();
            }
          }

          ctx.restore();
        }
      } catch (err) {
        // Fail-safe: ensure canvas error never halts render loop
      }

      animationFrameId = requestAnimationFrame(render);
    };

    render();

    return () => {
      window.removeEventListener("resize", onResize);
      window.removeEventListener("mousemove", onMouseMove);
      window.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(animationFrameId);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      style={{
        position: "fixed",
        top: 0,
        left: 0,
        width: "100%",
        height: "100%",
        pointerEvents: "none",
        zIndex: 0,
        opacity: 0.92,
      }}
    />
  );
}
