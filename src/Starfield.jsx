import { useEffect, useRef } from "react";

const STAR_PALETTE = [
  [255, 255, 255],
  [208, 224, 246],
  [173, 198, 229],
  [240, 219, 181],
];

function seededRandom(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

/**
 * Fixed celestial canvas: layered twinkling stars, faint constellation lines,
 * drifting golden dust and occasional shooting stars.
 */
export default function Starfield({ density = 1, className = "" }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext("2d");
    if (!ctx) return undefined;

    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    let reduced = motionQuery.matches;
    let width = 0;
    let height = 0;
    let dpr = 1;
    let rafId = 0;
    let running = true;
    let startedAt = 0;
    let lastTime = 0;
    let nextMeteor = 0;
    let stars = [];
    let constellations = [];
    let dust = [];
    let meteors = [];
    const pointer = { x: 0, y: 0, tx: 0, ty: 0 };

    const buildScene = () => {
      const rand = seededRandom(20261218 + Math.round(width + height));
      const starCount = Math.min(430, Math.max(120, Math.floor(((width * height) / 4200) * density)));
      stars = Array.from({ length: starCount }, () => {
        const color = STAR_PALETTE[Math.floor(rand() * STAR_PALETTE.length)];
        return {
          x: rand() * width,
          y: rand() * height,
          r: 0.35 + Math.pow(rand(), 2.4) * 1.55,
          base: 0.26 + rand() * 0.62,
          speed: 0.4 + rand() * 1.35,
          phase: rand() * Math.PI * 2,
          depth: 0.25 + rand() * 0.85,
          color,
          flare: rand() < 0.045,
        };
      });

      const clusterCount = Math.min(8, Math.max(3, Math.round(width / 250)));
      constellations = Array.from({ length: clusterCount }, () => {
        const centerX = width * 0.05 + rand() * width * 0.9;
        const centerY = height * 0.05 + rand() * height * 0.9;
        const count = 4 + Math.floor(rand() * 3);
        const span = 70 + rand() * 85;
        const points = Array.from({ length: count }, (_, index) => {
          const angle = (index / count) * Math.PI * 2 + rand() * 0.85;
          const radius = span * (0.35 + rand() * 0.65);
          return [
            centerX + Math.cos(angle) * radius,
            centerY + Math.sin(angle) * radius * 0.68,
          ];
        });
        return {
          points,
          phase: rand() * Math.PI * 2,
          color: rand() < 0.42 ? [216, 184, 134] : [160, 192, 228],
        };
      });

      dust = Array.from(
        { length: Math.min(62, Math.max(24, Math.floor(width / 24))) },
        () => ({
          x: rand() * width,
          y: rand() * height,
          r: 0.5 + rand() * 1.15,
          vy: 0.035 + rand() * 0.08,
          sway: 8 + rand() * 22,
          phase: rand() * Math.PI * 2,
          alpha: 0.12 + rand() * 0.3,
          warm: rand() < 0.72,
        }),
      );

      meteors = [];
      nextMeteor = 3600 + rand() * 4500;
    };

    const draw = (now) => {
      const t = (now - startedAt) / 1000;
      const dt = lastTime ? Math.min(0.05, (now - lastTime) / 1000) : 0.016;
      lastTime = now;

      pointer.x += (pointer.tx - pointer.x) * 0.045;
      pointer.y += (pointer.ty - pointer.y) * 0.045;

      ctx.clearRect(0, 0, width, height);

      constellations.forEach((cluster) => {
        const twinkle = 0.55 + 0.45 * Math.sin(t * 0.32 + cluster.phase);
        const [r, g, b] = cluster.color;
        ctx.lineWidth = 0.7;
        ctx.strokeStyle = `rgba(${r},${g},${b},${0.105 * twinkle})`;
        ctx.beginPath();
        cluster.points.forEach(([x, y], index) => {
          const px = x + pointer.x * 4;
          const py = y + pointer.y * 3;
          if (index === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        });
        ctx.stroke();

        cluster.points.forEach(([x, y]) => {
          const px = x + pointer.x * 4;
          const py = y + pointer.y * 3;
          ctx.beginPath();
          ctx.fillStyle = `rgba(${r},${g},${b},${0.4 * twinkle})`;
          ctx.arc(px, py, 1.2, 0, Math.PI * 2);
          ctx.fill();
        });
      });

      for (const star of stars) {
        const twinkle = 0.62 + 0.38 * Math.sin(t * star.speed + star.phase);
        const alpha = star.base * twinkle;
        const x = star.x + pointer.x * 8 * star.depth + Math.sin(t * 0.04 + star.phase) * 0.32;
        const y = star.y + pointer.y * 6 * star.depth + Math.cos(t * 0.03 + star.phase) * 0.28;
        const [r, g, b] = star.color;

        ctx.beginPath();
        ctx.fillStyle = `rgba(${r},${g},${b},${alpha})`;
        ctx.arc(x, y, star.r, 0, Math.PI * 2);
        ctx.fill();

        if (star.flare) {
          const length = star.r * (3.2 + twinkle * 1.35);
          ctx.strokeStyle = `rgba(${r},${g},${b},${alpha * 0.48})`;
          ctx.lineWidth = 0.7;
          ctx.beginPath();
          ctx.moveTo(x - length, y);
          ctx.lineTo(x + length, y);
          ctx.moveTo(x, y - length);
          ctx.lineTo(x, y + length);
          ctx.stroke();
        }
      }

      for (const mote of dust) {
        if (!reduced) {
          mote.y -= mote.vy * dt * 60;
          if (mote.y < -8) mote.y = height + 8;
        }
        const pulse = 0.55 + 0.45 * Math.sin(t * 0.8 + mote.phase);
        const x = mote.x + Math.sin(t * 0.24 + mote.phase) * mote.sway;
        const y = mote.y + Math.cos(t * 0.17 + mote.phase) * 5;
        ctx.beginPath();
        ctx.fillStyle = mote.warm
          ? `rgba(232,205,158,${mote.alpha * pulse})`
          : `rgba(170,202,235,${mote.alpha * pulse})`;
        ctx.arc(x, y, mote.r, 0, Math.PI * 2);
        ctx.fill();
      }

      if (!reduced && now > nextMeteor) {
        meteors.push({
          x: width * (0.55 + Math.random() * 0.42),
          y: height * (0.03 + Math.random() * 0.28),
          vx: -(320 + Math.random() * 220),
          vy: 160 + Math.random() * 130,
          life: 1.15,
          maxLife: 1.15,
        });
        nextMeteor = now + 5200 + Math.random() * 5600;
      }

      meteors = meteors.filter((meteor) => {
        if (reduced) return false;
        meteor.x += meteor.vx * dt;
        meteor.y += meteor.vy * dt;
        meteor.life -= dt;
        if (meteor.life <= 0) return false;

        const fade = Math.sin((meteor.life / meteor.maxLife) * Math.PI);
        const tailX = meteor.x - meteor.vx * 0.2;
        const tailY = meteor.y - meteor.vy * 0.2;
        const gradient = ctx.createLinearGradient(meteor.x, meteor.y, tailX, tailY);
        gradient.addColorStop(0, `rgba(255,246,224,${0.9 * fade})`);
        gradient.addColorStop(0.35, `rgba(226,195,142,${0.5 * fade})`);
        gradient.addColorStop(1, "rgba(226,195,142,0)");
        ctx.strokeStyle = gradient;
        ctx.lineWidth = 1.6;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(meteor.x, meteor.y);
        ctx.lineTo(tailX, tailY);
        ctx.stroke();
        return true;
      });
    };

    const tick = (now) => {
      if (!running) return;
      if (!startedAt) startedAt = now;
      draw(now);
      rafId = window.requestAnimationFrame(tick);
    };

    const start = () => {
      window.cancelAnimationFrame(rafId);
      if (reduced) {
        draw(performance.now());
        return;
      }
      startedAt = 0;
      lastTime = 0;
      running = true;
      rafId = window.requestAnimationFrame(tick);
    };

    const stop = () => {
      running = false;
      window.cancelAnimationFrame(rafId);
    };

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      buildScene();
      if (reduced) draw(performance.now());
    };

    const onPointerMove = (event) => {
      pointer.tx = (event.clientX / width - 0.5) * 2;
      pointer.ty = (event.clientY / height - 0.5) * 2;
    };

    const onVisibility = () => {
      if (document.hidden) stop();
      else start();
    };

    const onMotionChange = () => {
      reduced = motionQuery.matches;
      start();
    };

    resize();
    start();
    window.addEventListener("resize", resize);
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    document.addEventListener("visibilitychange", onVisibility);
    motionQuery.addEventListener("change", onMotionChange);

    return () => {
      stop();
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onPointerMove);
      document.removeEventListener("visibilitychange", onVisibility);
      motionQuery.removeEventListener("change", onMotionChange);
    };
  }, [density]);

  return <canvas ref={canvasRef} className={`starfield ${className}`.trim()} aria-hidden="true" />;
}