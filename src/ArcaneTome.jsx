import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ArcaneSigil } from "./ArcaneSigil";
import ArtifactLightbox from "./ArtifactLightbox";
import "./ArcaneTome.css";

const TURN_MS = 920;
const RELEASE_MS = 640;
const SWIPE_START = 8;
const SWIPE_COMMIT = 0.16;
const SWIPE_VELOCITY = 0.55;

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

const prefersReducedMotion = () =>
  typeof window !== "undefined" &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const isSinglePage = () =>
  typeof window !== "undefined" && window.matchMedia("(max-width: 760px)").matches;

const NOTE_COPY = [
  {
    glyph: "壹",
    body: "从山村市井与东方志怪中走来，阿岩戴着斗笠、披着蓑衣，握一根旧木杖，成为整个视觉系统的原点。",
    keywords: ["民间年画 · 青绿山水", "低饱和矿物色", "三视图 · 16 表情 · 6 动作"],
    quote: "山野有灵，落笔成卷。",
  },
  {
    glyph: "贰",
    body: "循着山径、林影与风的方向，把角色重新放回故事发生的现场，让每一站海报都像一页可以走进去的传说。",
    keywords: ["五站山野场景", "六组动作延展", "青绿 × 暖赭"],
    quote: "循风入画，步步成景。",
  },
  {
    glyph: "叁",
    body: "当角色离开纸面，走进日常器物，阿岩的颜色、轮廓与神情依然清晰可辨，像从书中带出的一件小小护身符。",
    keywords: ["16 款周边延展", "帆布包 · 马克杯 · 手机壳", "徽章 · 贴纸"],
    quote: "寄情于物，常伴左右。",
  },
];

const CHART_LINES = [
  "M34 62L88 44L124 92L78 128Z",
  "M198 44L236 68L226 112L184 96",
  "M52 322L96 286L142 318L116 366L66 360",
  "M196 304L236 268L264 312L238 352L204 336",
  "M162 206L202 168L244 206",
  "M70 160L112 178L126 222",
];

const CHART_STARS = [
  [34, 62, 2.2],
  [88, 44, 1.5],
  [124, 92, 1.8],
  [78, 128, 1.4],
  [198, 44, 1.6],
  [236, 68, 1.2],
  [226, 112, 1.7],
  [184, 96, 1.2],
  [52, 322, 1.9],
  [96, 286, 1.4],
  [142, 318, 1.8],
  [116, 366, 1.2],
  [66, 360, 1.4],
  [196, 304, 1.6],
  [236, 268, 1.3],
  [264, 312, 1.9],
  [238, 352, 1.2],
  [204, 336, 1.5],
  [162, 206, 1.9],
  [202, 168, 1.3],
  [244, 206, 1.7],
  [70, 160, 1.4],
  [112, 178, 1.6],
  [126, 222, 1.2],
  [34, 206, 1.1],
  [154, 58, 1.1],
  [278, 196, 1.3],
  [46, 402, 1.2],
  [268, 402, 1.5],
];

function CornerRune({ className = "" }) {
  return (
    <svg
      className={`tome-corner ${className}`.trim()}
      viewBox="0 0 96 96"
      fill="none"
      stroke="currentColor"
      aria-hidden="true"
    >
      <path d="M6 90V30C6 16.7 16.7 6 30 6h60" strokeWidth="1.4" strokeLinecap="round" />
      <path d="M15 77V33c0-10 8-18 18-18h44" strokeWidth="0.9" opacity="0.7" />
      <path d="M6 30c14 0 24-10 24-24" strokeWidth="0.9" opacity="0.55" />
      <path d="M26 26c9 0 16 7 16 16" strokeWidth="0.8" opacity="0.55" />
      <path d="M30 7l6 6-6 6-6-6z" fill="currentColor" stroke="none" />
      <path d="M7 30l6 6 6-6-6-6z" fill="currentColor" stroke="none" />
      <path d="M62 6c0 8 6 14 14 14M6 62c8 0 14 6 14 14" strokeWidth="0.8" opacity="0.5" />
      <circle cx="43" cy="43" r="2.2" fill="currentColor" stroke="none" />
    </svg>
  );
}

function StarChart() {
  return (
    <svg
      className="tome-endpaper__chart"
      viewBox="0 0 300 430"
      preserveAspectRatio="xMidYMid slice"
      fill="none"
      aria-hidden="true"
    >
      <g stroke="rgba(216,184,134,0.4)" strokeWidth="0.8">
        {CHART_LINES.map((d) => (
          <path key={d} d={d} />
        ))}
      </g>
      <g fill="rgba(243,225,184,0.86)">
        {CHART_STARS.map(([cx, cy, r], index) => (
          <circle key={`${cx}-${cy}-${index}`} cx={cx} cy={cy} r={r} />
        ))}
      </g>
      <g fill="none" stroke="rgba(157,184,210,0.3)" strokeWidth="0.7">
        <circle cx="150" cy="196" r="58" strokeDasharray="1 5" />
        <circle cx="150" cy="196" r="34" />
      </g>
    </svg>
  );
}

function TomeCover({ project }) {
  const shortEnglish = (project.english || "").split("/")[0].trim();

  return (
    <div className="tome-cover">
      <span className="tome-cover__leather" aria-hidden="true" />
      <span className="tome-cover__spine" aria-hidden="true">
        <i />
        <i />
        <i />
        <i />
      </span>

      <div className="tome-cover__panel">
        <div className="tome-cover__art">
          <img
            src={project.image}
            alt={`${project.title}封面插画`}
            draggable={false}
            loading="lazy"
            decoding="async"
          />
          <span className="tome-cover__artshade" aria-hidden="true" />
          <span className="tome-cover__kicker">
            ARCANE GRIMOIRE <i>✦</i> VOL. III
          </span>
        </div>

        <div className="tome-cover__plate">
          <span className="tome-cover__rule" aria-hidden="true">
            <i />
            ✦
            <i />
          </span>
          <h4>{project.title}</h4>
          <p>
            {shortEnglish} <span>·</span> CHARACTER GRIMOIRE
          </p>
        </div>
      </div>

      <span className="tome-cover__seal" aria-hidden="true">
        开卷
      </span>
      <span className="tome-cover__clasp" aria-hidden="true">
        <i />
      </span>
      <span className="tome-cover__sheen" aria-hidden="true" />

      <CornerRune className="tome-cover__corner tome-cover__corner--tl" />
      <CornerRune className="tome-cover__corner tome-cover__corner--tr" />
      <CornerRune className="tome-cover__corner tome-cover__corner--br" />
      <CornerRune className="tome-cover__corner tome-cover__corner--bl" />
    </div>
  );
}

function Endpaper({ variant = "back", project, onReset }) {
  const isBack = variant === "back";

  return (
    <div className={`tome-endpaper tome-endpaper--${variant}`}>
      <StarChart />
      <span className="tome-endpaper__sigil" aria-hidden="true">
        <ArcaneSigil />
      </span>
      <span className="tome-endpaper__frame" aria-hidden="true" />

      <CornerRune className="tome-endpaper__corner tome-endpaper__corner--tl" />
      <CornerRune className="tome-endpaper__corner tome-endpaper__corner--tr" />
      <CornerRune className="tome-endpaper__corner tome-endpaper__corner--br" />
      <CornerRune className="tome-endpaper__corner tome-endpaper__corner--bl" />

      <div className="tome-endpaper__inner">
        <span className="tome-endpaper__kicker">
          {isBack ? "FINIS · 卷终" : "AFTERWORD · 卷后记"}
        </span>
        <h4>{isBack ? "卷终" : "山野有灵"}</h4>
        <em>{isBack ? "THE END OF THIS VOLUME" : "A-YAN / FIELD NOTES"}</em>
        <span className="tome-endpaper__rule" aria-hidden="true">
          <i />
          ✦
          <i />
        </span>
        <p>
          {isBack
            ? "三页展板已尽数收录。可随时重新翻阅。"
            : "从山村市井到星图深处，阿岩的故事暂歇于此。合上书页，山风仍在。"}
        </p>

        {isBack ? (
          <button type="button" className="tome-endpaper__btn" onClick={onReset}>
            <span>重新翻阅</span>
            <i aria-hidden="true">↺</i>
          </button>
        ) : (
          <span className="tome-endpaper__hint">
            <i aria-hidden="true">✦</i>
            {project.title} · CHARACTER GRIMOIRE
          </span>
        )}
      </div>

      <span className="tome-endpaper__gutter" aria-hidden="true" />
    </div>
  );
}

function PageFace({ page, index, total }) {
  return (
    <div className="tome-page">
      <img
        className="tome-page__img"
        src={page.src}
        alt={page.alt}
        draggable={false}
        loading="lazy"
        decoding="async"
      />
      <span className="tome-page__tint" aria-hidden="true" />
      <span className="tome-page__frame" aria-hidden="true" />
      <span className="tome-page__folio">
        PLATE 0{index + 1} / 0{total}
      </span>
      <span className="tome-page__label">
        <strong>{page.label}</strong>
        <small>{page.english}</small>
      </span>
      <span className="tome-page__gutter" aria-hidden="true" />
      <span className="tome-page__curl" aria-hidden="true" />
    </div>
  );
}

function NoteFace({ note }) {
  return (
    <div className="tome-note">
      <span className="tome-note__wash" aria-hidden="true">
        {note.glyph}
      </span>
      <span className="tome-note__sigil" aria-hidden="true">
        <ArcaneSigil />
      </span>
      <span className="tome-note__frame" aria-hidden="true" />

      <CornerRune className="tome-note__corner tome-note__corner--tl" />
      <CornerRune className="tome-note__corner tome-note__corner--tr" />
      <CornerRune className="tome-note__corner tome-note__corner--br" />
      <CornerRune className="tome-note__corner tome-note__corner--bl" />

      <div className="tome-note__inner">
        <span className="tome-note__kicker">CHAPTER NOTE · {note.index}</span>
        <h4>{note.label}</h4>
        <em>{note.english}</em>
        <span className="tome-note__rule" aria-hidden="true">
          <i />
          ✦
          <i />
        </span>
        <p>{note.body}</p>
        <ul>
          {note.keywords.map((keyword) => (
            <li key={keyword}>{keyword}</li>
          ))}
        </ul>
        <blockquote>{note.quote}</blockquote>
      </div>

      <span className="tome-note__gutter" aria-hidden="true" />
      <span className="tome-note__folio">{note.index}</span>
    </div>
  );
}

export default function ArcaneTome({ project }) {
  const pages = project?.boards ?? [];
  const pageCount = pages.length;
  const leafCount = pageCount + 1;

  const notes = useMemo(
    () =>
      pages.map((page, index) => ({
        ...NOTE_COPY[index % NOTE_COPY.length],
        label: page.label,
        english: page.english,
        index: `0${index + 1}`,
      })),
    [pages],
  );

  const [flipped, setFlipped] = useState(0);
  const [turning, setTurning] = useState(null);
  const [dragging, setDragging] = useState(false);
  const [busy, setBusy] = useState(false);
  const [zoomed, setZoomed] = useState(null);

  const bookRef = useRef(null);
  const leafRefs = useRef([]);
  const stateRef = useRef({ flipped: 0, busy: false });
  const dragRef = useRef(null);
  const timersRef = useRef(new Set());

  const later = useCallback((fn, ms) => {
    const id = window.setTimeout(() => {
      timersRef.current.delete(id);
      fn();
    }, ms);
    timersRef.current.add(id);
    return id;
  }, []);

  useEffect(() => {
    const timers = timersRef.current;
    return () => {
      timers.forEach((id) => window.clearTimeout(id));
      timers.clear();
    };
  }, []);

  useEffect(() => {
    stateRef.current.flipped = 0;
    stateRef.current.busy = false;
    dragRef.current = null;
    leafRefs.current.forEach((leaf) => {
      const inner = leaf?.querySelector(".tome-leaf__inner");
      if (inner) {
        inner.style.transition = "";
        inner.style.transform = "";
      }
    });
    setFlipped(0);
    setTurning(null);
    setDragging(false);
    setBusy(false);
  }, [project?.id]);

  const clearLeafStyle = (index) => {
    const inner = leafRefs.current[index]?.querySelector(".tome-leaf__inner");
    if (!inner) return;
    inner.style.transition = "";
    inner.style.transform = "";
  };

  const flipOne = (dir, onDone) => {
    const cur = stateRef.current.flipped;
    const next = cur + dir;
    if (stateRef.current.busy || next < 0 || next > leafCount) return false;

    const leafIndex = dir > 0 ? cur : cur - 1;
    stateRef.current.busy = true;
    setBusy(true);
    setTurning(leafIndex);
    stateRef.current.flipped = next;
    setFlipped(next);

    const reduce = prefersReducedMotion();
    later(
      () => {
        setTurning(null);
        stateRef.current.busy = false;
        setBusy(false);
        onDone?.();
      },
      reduce ? 60 : TURN_MS + 40,
    );
    return true;
  };

  const turnBy = (dir) => {
    if (stateRef.current.busy) return;
    const cur = stateRef.current.flipped;
    const next = cur + dir;
    if (next < 0 || next > leafCount) return;
    flipOne(dir);
  };

  const goTo = (target) => {
    if (stateRef.current.busy) return;
    const clamped = clamp(target, 0, leafCount);
    const start = stateRef.current.flipped;
    if (clamped === start) return;

    const dir = clamped > start ? 1 : -1;
    const step = () => {
      if (stateRef.current.flipped === clamped) return;
      flipOne(dir, () => {
        if (stateRef.current.flipped !== clamped) {
          later(step, 60);
        }
      });
    };
    step();
  };

  const resetBook = () => {
    if (stateRef.current.busy) return;
    stateRef.current.busy = true;
    setBusy(true);
    dragRef.current = null;
    setTurning(null);
    setDragging(false);
    stateRef.current.flipped = 0;
    setFlipped(0);

    later(
      () => {
        stateRef.current.busy = false;
        setBusy(false);
      },
      prefersReducedMotion() ? 60 : TURN_MS + 60,
    );
  };

  const openZoom = (page, index) => {
    setZoomed({
      src: page.src,
      alt: page.alt,
      title: page.label,
      kicker: `ARCANE GRIMOIRE · PLATE 0${index + 1}`,
      caption: `${project.title} / ${page.english}`,
    });
  };

  const closeZoom = useCallback(() => setZoomed(null), []);

  const handlePointerDown = (event) => {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    if (event.target.closest("button, a, [data-tome-ui]")) return;
    if (zoomed || stateRef.current.busy) return;

    const book = bookRef.current;
    if (!book) return;
    const rect = book.getBoundingClientRect();
    const cur = stateRef.current.flipped;
    const single = isSinglePage();
    const pageW = single ? rect.width : rect.width / 2;

    // A closed tome only accepts gestures on its visible cover, not on the empty left half.
    if (cur === 0) {
      const coverLeft = single ? rect.left : rect.right - pageW;
      if (
        event.clientX < coverLeft - 4 ||
        event.clientX > rect.right + 4 ||
        event.clientY < rect.top - 4 ||
        event.clientY > rect.bottom + 4
      ) {
        return;
      }
    }

    dragRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      lastX: event.clientX,
      lastT: performance.now(),
      vx: 0,
      rectLeft: rect.left,
      pageW,
      rectWidth: rect.width,
      single,
      cur,
      closedBook: cur === 0,
      started: false,
      cancelled: false,
      moved: false,
      dir: 0,
      leaf: -1,
      progress: 0,
    };

    try {
      book.setPointerCapture(event.pointerId);
    } catch {
      /* pointer capture is best-effort */
    }
  };

  const handlePointerMove = (event) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;

    const dx = event.clientX - drag.startX;
    const dy = event.clientY - drag.startY;
    const now = performance.now();
    const dt = Math.max(1, now - drag.lastT);
    drag.vx = (event.clientX - drag.lastX) / dt;
    drag.lastX = event.clientX;
    drag.lastT = now;

    if (Math.abs(dx) > 5 || Math.abs(dy) > 5) drag.moved = true;

    if (!drag.started) {
      if (Math.abs(dx) < SWIPE_START && Math.abs(dy) < SWIPE_START) return;

      if (drag.closedBook) {
        if (dx < -18 && Math.abs(dx) > Math.abs(dy)) {
          dragRef.current = null;
          try {
            bookRef.current?.releasePointerCapture(event.pointerId);
          } catch {
            /* noop */
          }
          goTo(1);
        }
        return;
      }

      if (Math.abs(dy) > Math.abs(dx)) {
        drag.cancelled = true;
        dragRef.current = null;
        return;
      }

      let dir = 0;
      if (drag.single) {
        if (dx < 0 && drag.cur < leafCount) dir = 1;
        else if (dx > 0 && drag.cur > 0) dir = -1;
      } else {
        const onRight = drag.startX >= drag.rectLeft + drag.rectWidth / 2;
        if (onRight && dx < 0 && drag.cur < leafCount) dir = 1;
        else if (!onRight && dx > 0 && drag.cur > 0) dir = -1;
      }

      if (!dir) {
        drag.cancelled = true;
        return;
      }

      drag.dir = dir;
      drag.started = true;
      drag.leaf = dir > 0 ? drag.cur : drag.cur - 1;
      stateRef.current.busy = true;
      setBusy(true);
      setTurning(drag.leaf);
      setDragging(true);

      const inner = leafRefs.current[drag.leaf]?.querySelector(".tome-leaf__inner");
      if (inner) inner.style.transition = "none";
      if (event.cancelable) event.preventDefault();
    }

    if (!drag.started) return;
    if (event.cancelable) event.preventDefault();

    const inner = leafRefs.current[drag.leaf]?.querySelector(".tome-leaf__inner");
    if (!inner) return;

    const progress =
      drag.dir > 0
        ? clamp(-dx / drag.pageW, 0, 1)
        : clamp(dx / drag.pageW, 0, 1);
    drag.progress = progress;

    const angle = drag.dir > 0 ? -180 * progress : -180 + 180 * progress;
    inner.style.transform = `rotateY(${angle}deg)`;
  };

  const finishDrag = (event, cancelled = false) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;

    dragRef.current = null;
    try {
      bookRef.current?.releasePointerCapture(event.pointerId);
    } catch {
      /* noop */
    }

    if (!drag.started) {
      if (cancelled || drag.cancelled || drag.moved) return;

      if (drag.closedBook) {
        goTo(1);
        return;
      }

      if (drag.single) {
        const relative = (drag.startX - drag.rectLeft) / drag.pageW;
        turnBy(relative < 0.26 ? -1 : 1);
      } else {
        const onRight = drag.startX >= drag.rectLeft + drag.rectWidth / 2;
        turnBy(onRight ? 1 : -1);
      }
      return;
    }

    const inner = leafRefs.current[drag.leaf]?.querySelector(".tome-leaf__inner");
    const reduce = prefersReducedMotion();
    const flicked =
      Math.abs(drag.vx) > SWIPE_VELOCITY &&
      ((drag.dir > 0 && drag.vx < 0) || (drag.dir < 0 && drag.vx > 0));
    const complete = !cancelled && (drag.progress > SWIPE_COMMIT || flicked);
    const targetAngle =
      drag.dir > 0 ? (complete ? -180 : 0) : complete ? 0 : -180;
    const duration = reduce ? 1 : RELEASE_MS;

    if (inner) {
      inner.style.transition = `transform ${duration}ms cubic-bezier(0.22, 0.72, 0.22, 1)`;
      void inner.offsetWidth;
      inner.style.transform = `rotateY(${targetAngle}deg)`;
    }

    const next = drag.cur + (complete ? drag.dir : 0);

    later(
      () => {
        if (complete) {
          stateRef.current.flipped = next;
          setFlipped(next);
        }
        if (inner) {
          inner.style.transition = "";
          inner.style.transform = "";
        }
        setDragging(false);
        setTurning(null);
        stateRef.current.busy = false;
        setBusy(false);
      },
      duration + 30,
    );
  };

  const handleKeyDown = (event) => {
    if (event.target.closest("button, a")) return;

    if (event.key === "ArrowRight" || event.key === "PageDown") {
      event.preventDefault();
      turnBy(1);
    } else if (event.key === "ArrowLeft" || event.key === "PageUp") {
      event.preventDefault();
      turnBy(-1);
    } else if (
      (event.key === "Enter" || event.key === " ") &&
      stateRef.current.flipped === 0
    ) {
      event.preventDefault();
      goTo(1);
    }
  };

  if (!project || !pageCount) return null;

  const currentPage = flipped >= 1 && flipped <= pageCount ? flipped : 0;
  const atEnd = flipped >= leafCount;
  const statusLabel =
    flipped === 0
      ? "合卷"
      : atEnd
        ? "卷终"
        : `第 0${flipped} 页 / 共 0${pageCount} 页`;

  return (
    <div className="tome-showcase">
      <div className="tome-stage">
        <div className="tome-stage__aura" aria-hidden="true" />

        <div
          ref={bookRef}
          className={`tome-book ${flipped === 0 ? "is-closed" : "is-open"} ${
            dragging ? "is-dragging" : ""
          } ${atEnd ? "is-finished" : ""}`}
          tabIndex={0}
          role="group"
          aria-roledescription="魔法书"
          aria-label={`${project.title} 魔法书展板，点击封面打开，拖动书页或使用方向键翻页`}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={(event) => finishDrag(event, false)}
          onPointerCancel={(event) => finishDrag(event, true)}
          onKeyDown={handleKeyDown}
          onDragStart={(event) => event.preventDefault()}
        >
          <div className="tome__stack" aria-hidden="true" />
          <div className="tome__base-cover" aria-hidden="true" />
          <div className="tome__spine-glow" aria-hidden="true" />

          <div className="tome__right-base" data-tome-ui>
            <Endpaper variant="back" project={project} onReset={resetBook} />
          </div>

          <div
            className={`tome-leaf ${0 < flipped ? "is-flipped" : ""} ${
              turning === 0 ? "is-turning" : ""
            }`}
            style={{ zIndex: turning === 0 ? 90 : 0 < flipped ? 10 : 50 }}
            ref={(el) => {
              leafRefs.current[0] = el;
            }}
          >
            <div className="tome-leaf__inner">
              <div className="tome-leaf__face tome-leaf__face--front">
                <TomeCover project={project} />
              </div>
              <div className="tome-leaf__face tome-leaf__face--back">
                <NoteFace note={notes[0]} />
              </div>
            </div>
          </div>

          {pages.map((page, pageIndex) => {
            const leafIndex = pageIndex + 1;
            const isFlipped = leafIndex < flipped;
            const isTurning = turning === leafIndex;
            const zIndex = isTurning ? 90 : isFlipped ? 10 + leafIndex : 50 - leafIndex;

            return (
              <div
                key={page.src}
                className={`tome-leaf ${isFlipped ? "is-flipped" : ""} ${
                  isTurning ? "is-turning" : ""
                }`}
                style={{ zIndex }}
                ref={(el) => {
                  leafRefs.current[leafIndex] = el;
                }}
              >
                <div className="tome-leaf__inner">
                  <div className="tome-leaf__face tome-leaf__face--front">
                    <PageFace page={page} index={pageIndex} total={pageCount} />
                  </div>
                  <div className="tome-leaf__face tome-leaf__face--back">
                    {pageIndex < pageCount - 1 ? (
                      <NoteFace note={notes[pageIndex + 1]} />
                    ) : (
                      <Endpaper variant="afterword" project={project} />
                    )}
                  </div>
                </div>
              </div>
            );
          })}

          <div className="tome-ribbon" aria-hidden="true" />

          <div className="tome-tabs" data-tome-ui>
            {pages.map((page, index) => {
              const pageNumber = index + 1;
              const active = currentPage === pageNumber;
              return (
                <button
                  key={page.src}
                  type="button"
                  className={`tome-tab ${active ? "is-active" : ""}`}
                  onClick={() => goTo(pageNumber)}
                  aria-label={`翻到第 ${pageNumber} 页：${page.label}`}
                  aria-current={active ? "page" : undefined}
                >
                  <span>0{pageNumber}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="tome-controls">
          <button
            type="button"
            className="tome-controls__arrow"
            onClick={() => turnBy(-1)}
            disabled={busy || flipped === 0}
            aria-label="上一页"
          >
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" aria-hidden="true">
              <path
                d="M14.5 5.5 8 12l6.5 6.5"
                stroke="currentColor"
                strokeWidth="1.4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>

          <div className="tome-controls__center">
            <span className="tome-controls__label" aria-live="polite">
              {statusLabel}
            </span>
            <div className="tome-controls__dots">
              {pages.map((page, index) => (
                <button
                  key={page.src}
                  type="button"
                  tabIndex={-1}
                  className={`tome-controls__dot ${
                    currentPage === index + 1 ? "is-active" : ""
                  }`}
                  onClick={() => goTo(index + 1)}
                  aria-label={`翻到第 ${index + 1} 页`}
                />
              ))}
            </div>
          </div>

          <button
            type="button"
            className="tome-controls__arrow"
            onClick={() => turnBy(1)}
            disabled={busy || atEnd}
            aria-label="下一页"
          >
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" aria-hidden="true">
              <path
                d="M9.5 5.5 16 12l-6.5 6.5"
                stroke="currentColor"
                strokeWidth="1.4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>
        </div>

        <div className="tome-hints">
          <span className="tome-hints__gesture">
            {flipped === 0
              ? "点击封面 · 翻开魔导书"
              : atEnd
                ? "可重新翻阅 · 或使用上方箭头回看"
                : "拖动书页 · 或点击两侧翻页"}
          </span>
          <i className="tome-hints__divider" aria-hidden="true" />
          <button
            type="button"
            className="tome-hints__zoom"
            disabled={!currentPage}
            onClick={() => {
              if (!currentPage) return;
              openZoom(pages[currentPage - 1], currentPage - 1);
            }}
          >
            查看当前页原图
            <svg viewBox="0 0 24 24" width="13" height="13" fill="none" aria-hidden="true">
              <path
                d="M9 4H4v5M15 4h5v5M20 15v5h-5M4 15v5h5"
                stroke="currentColor"
                strokeWidth="1.4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>
        </div>
      </div>

      <ArtifactLightbox item={zoomed} onClose={closeZoom} />
    </div>
  );
}