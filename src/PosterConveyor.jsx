import { useCallback, useEffect, useRef, useState } from "react";
import ArtifactLightbox from "./ArtifactLightbox";
import "./PosterConveyor.css";

/**
 * A slow rightward "sushi conveyor" of product posters.
 * Two identical sets make the rightward marquee seamless.
 * Users can grab and drag the belt left / right (mouse, touch, pen) or use
 * arrow keys while a card is focused; a firm fling coasts briefly with
 * friction before handing control back to the slow drift.
 */
export default function PosterConveyor({ posters }) {
  const [active, setActive] = useState(null);
  const viewportRef = useRef(null);
  const trackRef = useRef(null);
  const beltRef = useRef(null);
  const gestureRef = useRef(null);
  const flagsRef = useRef({
    hovered: false,
    keyboardFocus: false,
    pressed: false,
    dragging: false,
    inertia: false,
  });
  const inertiaRef = useRef({ raf: 0 });
  const suppressClickRef = useRef(false);
  const suppressTimerRef = useRef(0);

  const close = useCallback(() => setActive(null), []);

  /* ---------- Web Animations bridge for the CSS belt animations ---------- */
  const getAnims = useCallback(() => {
    const track = trackRef.current;
    const belt = beltRef.current;
    if (!track || typeof track.getAnimations !== "function") {
      return { trackAnim: null, beltAnim: null };
    }
    const trackAnim = track.getAnimations().find((a) => a.animationName === "posterConveyor") || null;
    if (!trackAnim) return { trackAnim: null, beltAnim: null };
    const beltAnim =
      typeof document.getAnimations === "function"
        ? document
            .getAnimations()
            .find(
              (a) =>
                a.animationName === "posterBeltRun" &&
                (!belt || !a.effect?.target || a.effect.target === belt),
            ) || null
        : null;
    return { trackAnim, beltAnim };
  }, []);

  const pauseAnims = useCallback((anims) => {
    if (!anims) return;
    if (anims.trackAnim && anims.trackAnim.playState !== "paused") {
      anims.trackAnim.pause();
    }
    if (anims.beltAnim && anims.beltAnim.playState !== "paused") {
      anims.beltAnim.pause();
    }
  }, []);

  const playAnims = useCallback((anims) => {
    if (!anims) return;
    if (anims.trackAnim && anims.trackAnim.playState !== "running") {
      anims.trackAnim.play();
    }
    if (anims.beltAnim && anims.beltAnim.playState !== "running") {
      anims.beltAnim.play();
    }
  }, []);

  const syncPlayback = useCallback(() => {
    const f = flagsRef.current;
    const shouldPause = f.hovered || f.keyboardFocus || f.pressed || f.dragging || f.inertia;
    const anims = getAnims();
    if (!anims.trackAnim) return;
    if (shouldPause) pauseAnims(anims);
    else playAnims(anims);
  }, [getAnims, pauseAnims, playAnims]);

  const cancelInertia = useCallback(
    (resume = false) => {
      if (inertiaRef.current.raf) {
        cancelAnimationFrame(inertiaRef.current.raf);
        inertiaRef.current.raf = 0;
      }
      if (flagsRef.current.inertia) {
        flagsRef.current.inertia = false;
        if (resume) syncPlayback();
      }
    },
    [syncPlayback],
  );

  const startInertia = useCallback(
    (velocityPx, anims) => {
      const track = trackRef.current;
      const trackAnim = anims?.trackAnim;
      if (!track || !trackAnim) return false;
      const duration = Number(trackAnim.effect?.getTiming?.().duration) || 0;
      const halfWidth = track.scrollWidth / 2;
      if (!duration || !halfWidth) return false;

      const MAX_VELOCITY = 2000; // px/s — keeps hard flings from spinning the belt
      const MIN_VELOCITY = 130; // px/s — gentler drags settle without coasting
      const STOP_VELOCITY = 14;
      const FRICTION_TAU = 0.34; // seconds; coast distance ≈ v0 * tau

      let velocity = Math.max(-MAX_VELOCITY, Math.min(MAX_VELOCITY, velocityPx));
      if (Math.abs(velocity) < MIN_VELOCITY) return false;

      const beltAnim = anims.beltAnim;
      pauseAnims(anims);
      flagsRef.current.inertia = true;
      cancelAnimationFrame(inertiaRef.current.raf);
      let last = performance.now();

      const step = (now) => {
        if (!flagsRef.current.inertia) return;
        let dt = (now - last) / 1000;
        last = now;
        if (dt <= 0) {
          inertiaRef.current.raf = requestAnimationFrame(step);
          return;
        }
        if (dt > 0.05) dt = 0.05; // tab-switch / long-frame guard

        const decay = Math.exp(-dt / FRICTION_TAU);
        const pxDelta = velocity * FRICTION_TAU * (1 - decay);
        velocity *= decay;

        const current = Number(trackAnim.currentTime) || 0;
        const next = current + (pxDelta / halfWidth) * duration;
        const wrapped = ((next % duration) + duration) % duration;
        trackAnim.currentTime = wrapped;
        if (beltAnim) beltAnim.currentTime = wrapped;

        if (Math.abs(velocity) < STOP_VELOCITY) {
          inertiaRef.current.raf = 0;
          flagsRef.current.inertia = false;
          syncPlayback();
          return;
        }
        inertiaRef.current.raf = requestAnimationFrame(step);
      };

      inertiaRef.current.raf = requestAnimationFrame(step);
      return true;
    },
    [pauseAnims, syncPlayback],
  );

  const endGesture = useCallback(
    (event, cancelled) => {
      const g = gestureRef.current;
      if (!g) return;
      if (event && event.pointerId !== undefined && event.pointerId !== g.pointerId) return;
      gestureRef.current = null;

      const vp = viewportRef.current;
      let inertiaVelocity = 0;
      if (g.dragging) {
        if (vp?.hasPointerCapture?.(g.pointerId)) {
          try {
            vp.releasePointerCapture(g.pointerId);
          } catch {
            /* pointer capture may already be gone */
          }
        }
        vp?.classList.remove("is-dragging");
        flagsRef.current.dragging = false;
        if (!cancelled) {
          suppressClickRef.current = true;
          window.clearTimeout(suppressTimerRef.current);
          suppressTimerRef.current = window.setTimeout(() => {
            suppressClickRef.current = false;
          }, 300);

          // Fling velocity from the pointer's recent motion; if the pointer
          // rested briefly before lifting, treat it as a gentle drop.
          const idle = performance.now() - g.lastMoveTime;
          if (idle < 70 && Number.isFinite(g.velocity)) inertiaVelocity = g.velocity;
        }
      }

      flagsRef.current.pressed = false;

      // Re-evaluate hover from the release point so a drag released outside
      // the belt never leaves the animation stuck paused.
      if (g.pointerType !== "touch" && vp) {
        const hasPoint =
          event &&
          event.type !== "blur" &&
          typeof event.clientX === "number" &&
          typeof event.clientY === "number";
        if (hasPoint) {
          const rect = vp.getBoundingClientRect();
          flagsRef.current.hovered =
            event.clientX >= rect.left &&
            event.clientX <= rect.right &&
            event.clientY >= rect.top &&
            event.clientY <= rect.bottom;
        } else {
          flagsRef.current.hovered = false;
        }
      }

      const startedInertia =
        !cancelled &&
        g.dragging &&
        Math.abs(inertiaVelocity) > 0 &&
        startInertia(inertiaVelocity, g.anims);
      if (!startedInertia) syncPlayback();
    },
    [startInertia, syncPlayback],
  );

  useEffect(() => {
    const onMove = (event) => {
      const g = gestureRef.current;
      if (!g || event.pointerId !== g.pointerId) return;
      const dx = event.clientX - g.startX;
      const dy = event.clientY - g.startY;

      // Exponentially smoothed pointer velocity for release inertia.
      const now = performance.now();
      const dt = now - g.lastMoveTime;
      if (dt > 0) {
        const instant = ((event.clientX - g.lastX) / dt) * 1000;
        if (Number.isFinite(instant)) {
          const weight = dt > 90 ? 1 : 0.5;
          g.velocity = g.velocity * (1 - weight) + instant * weight;
        }
      }
      g.lastX = event.clientX;
      g.lastMoveTime = now;

      if (!g.dragging) {
        const absX = Math.abs(dx);
        const absY = Math.abs(dy);
        if (absX < 5 && absY < 5) return;
        // Touch / pen: vertical intent hands the gesture back to page scroll.
        if (g.pointerType !== "mouse" && absY > absX * 1.05) {
          endGesture(event, true);
          return;
        }
        if (absX < 5) return;

        g.dragging = true;
        flagsRef.current.dragging = true;
        const vp = viewportRef.current;
        vp?.classList.add("is-dragging");
        try {
          vp?.setPointerCapture(event.pointerId);
        } catch {
          /* synthetic / already released pointer */
        }
      }

      if (event.cancelable) event.preventDefault();

      if (g.anims?.trackAnim) {
        const track = trackRef.current;
        if (!track) return;
        const duration = Number(g.anims.trackAnim.effect?.getTiming?.().duration) || 0;
        const halfWidth = track.scrollWidth / 2;
        if (!duration || !halfWidth) return;
        const nextTime = g.baseTime + (dx / halfWidth) * duration;
        const wrapped = ((nextTime % duration) + duration) % duration;
        g.anims.trackAnim.currentTime = wrapped;
        if (g.anims.beltAnim) g.anims.beltAnim.currentTime = wrapped;
      } else {
        // Reduced-motion / scroll fallback
        const vp = viewportRef.current;
        if (vp) vp.scrollLeft = g.baseScrollLeft - dx;
      }
    };

    const onUp = (event) => endGesture(event, false);
    const onCancel = (event) => endGesture(event, true);
    const onWindowBlur = () => endGesture(null, true);

    window.addEventListener("pointermove", onMove, { passive: false });
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onCancel);
    window.addEventListener("blur", onWindowBlur);
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onCancel);
      window.removeEventListener("blur", onWindowBlur);
    };
  }, [endGesture]);

  useEffect(
    () => () => {
      window.clearTimeout(suppressTimerRef.current);
      if (inertiaRef.current.raf) cancelAnimationFrame(inertiaRef.current.raf);
      inertiaRef.current.raf = 0;
    },
    [],
  );

  /* ---------- Input handlers ---------- */
  const handlePointerDown = (event) => {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    if (gestureRef.current) return;
    cancelInertia(false);
    const vp = viewportRef.current;
    const anims = getAnims();
    let baseTime = 0;
    if (anims.trackAnim) {
      baseTime = Number(anims.trackAnim.currentTime) || 0;
      pauseAnims(anims);
      // Keep the brass belt pattern locked to the card phase before scrubbing.
      if (anims.beltAnim) anims.beltAnim.currentTime = baseTime;
    }
    gestureRef.current = {
      pointerId: event.pointerId,
      pointerType: event.pointerType || "mouse",
      startX: event.clientX,
      startY: event.clientY,
      baseTime,
      baseScrollLeft: vp?.scrollLeft || 0,
      anims,
      dragging: false,
      lastX: event.clientX,
      lastMoveTime: performance.now(),
      velocity: 0,
    };
    flagsRef.current.pressed = true;
  };

  const handlePointerEnter = (event) => {
    if (event.pointerType === "touch") return;
    flagsRef.current.hovered = true;
    syncPlayback();
  };

  const handlePointerLeave = (event) => {
    if (event.pointerType === "touch") return;
    if (gestureRef.current?.dragging) return;
    flagsRef.current.hovered = false;
    syncPlayback();
  };

  const handlePointerMoveHover = (event) => {
    if (event.pointerType === "touch" || flagsRef.current.hovered || gestureRef.current) return;
    flagsRef.current.hovered = true;
    syncPlayback();
  };

  const handleFocus = (event) => {
    let isKeyboard = false;
    try {
      isKeyboard = event.target.matches(":focus-visible");
    } catch {
      isKeyboard = false;
    }
    if (!isKeyboard) return;
    flagsRef.current.keyboardFocus = true;
    syncPlayback();
  };

  const handleBlur = (event) => {
    if (viewportRef.current?.contains(event.relatedTarget)) return;
    if (!flagsRef.current.keyboardFocus) return;
    flagsRef.current.keyboardFocus = false;
    syncPlayback();
  };

  const handleKeyDown = (event) => {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    const goingRight = event.key === "ArrowRight";
    const anims = getAnims();
    if (anims.trackAnim) {
      event.preventDefault();
      cancelInertia(false);
      const duration = Number(anims.trackAnim.effect?.getTiming?.().duration) || 0;
      const count = posters?.length || 1;
      if (!duration) return;
      pauseAnims(anims);
      flagsRef.current.keyboardFocus = true;
      const step = duration / count;
      const current = Number(anims.trackAnim.currentTime) || 0;
      const next = current + (goingRight ? -step : step);
      const wrapped = ((next % duration) + duration) % duration;
      anims.trackAnim.currentTime = wrapped;
      if (anims.beltAnim) anims.beltAnim.currentTime = wrapped;
    } else {
      // Reduced-motion / scroll fallback
      event.preventDefault();
      const vp = viewportRef.current;
      if (!vp) return;
      const stepPx = Math.max(180, vp.clientWidth * 0.42);
      vp.scrollBy({ left: goingRight ? stepPx : -stepPx, behavior: "smooth" });
    }
  };

  const handleClickCapture = (event) => {
    if (!suppressClickRef.current) return;
    suppressClickRef.current = false;
    window.clearTimeout(suppressTimerRef.current);
    event.preventDefault();
    event.stopPropagation();
  };

  const handleDragStart = (event) => {
    event.preventDefault();
  };

  if (!posters?.length) return null;

  const openPoster = (poster, index) => {
    setActive({
      src: poster.src,
      alt: poster.alt,
      title: `${poster.name} · ${poster.product}`,
      kicker: `POSTER GALLERY · PLATE 0${index + 1}`,
      caption: poster.en,
    });
  };

  const renderSet = (copy) => (
    <div
      className="poster-conveyor__set"
      key={copy}
      aria-hidden={copy === 1 ? "true" : undefined}
    >
      {posters.map((poster, index) => (
        <figure className="poster-card" key={`${copy}-${poster.src}`}>
          <button
            type="button"
            className="poster-card__button"
            onClick={() => openPoster(poster, index)}
            tabIndex={copy === 1 ? -1 : 0}
            aria-label={`查看${poster.name}${poster.product}产品海报`}
          >
            <span className="poster-card__frame">
              <img
                src={poster.src}
                alt={copy === 0 ? poster.alt : ""}
                draggable={false}
                loading="lazy"
                decoding="async"
              />
              <span className="poster-card__edge" aria-hidden="true" />
            </span>
          </button>
        </figure>
      ))}
    </div>
  );

  return (
    <section
      className="poster-conveyor"
      style={{ "--pc-count": String(posters.length) }}
      aria-label="产品海报：商品海报展示"
    >
      <header className="poster-conveyor__head">
        <div>
          <span className="poster-conveyor__kicker">✦ POSTER GALLERY</span>
          <h4>
            产品海报
            <em>/ PRODUCT POSTERS</em>
          </h4>
        </div>
        <p>左右拖动查看 · 悬停停驻 · 点击查看大图</p>
      </header>

      <div
        className="poster-conveyor__viewport"
        ref={viewportRef}
        onPointerDown={handlePointerDown}
        onPointerEnter={handlePointerEnter}
        onPointerLeave={handlePointerLeave}
        onPointerMove={handlePointerMoveHover}
        onFocus={handleFocus}
        onBlur={handleBlur}
        onKeyDown={handleKeyDown}
        onClickCapture={handleClickCapture}
        onDragStart={handleDragStart}
      >
        <div className="poster-conveyor__track" ref={trackRef}>
          {renderSet(0)}
          {renderSet(1)}
        </div>
        <div className="poster-conveyor__belt" ref={beltRef} aria-hidden="true" />
      </div>

      <ArtifactLightbox item={active} onClose={close} />
    </section>
  );
}