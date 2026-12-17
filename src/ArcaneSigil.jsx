const RUNE_PATHS = [
  "M12 3v28M12 5l8 7M12 16l8 7",
  "M6 31V4l12 12L6 28",
  "M12 2v30M5 10l7-6 7 6M5 24l7 6 7-6",
  "M6 4l12 26M18 4 6 30",
  "M12 2v30M5 8l14 8M19 8 5 16",
  "M6 32V4h10l-4 10 4 10H6",
  "M12 2v30M5 14l7-8 7 8M5 22l7 8 7-8",
  "M6 4v24l9-7 5 10",
  "M5 6l14 22M19 6 5 28M12 2v6",
];

function RuneGlyph({ index = 0 }) {
  const path = RUNE_PATHS[index % RUNE_PATHS.length];
  return (
    <svg viewBox="0 0 24 34" width="24" height="34" aria-hidden="true">
      <path d={path} />
      <circle cx="12" cy="17" r="1.1" />
    </svg>
  );
}

export function ArcaneSigil({ className = "" }) {
  const ticks = Array.from({ length: 72 }, (_, index) => {
    const angle = (index / 72) * Math.PI * 2;
    const major = index % 6 === 0;
    const outer = 270;
    const inner = major ? 253 : 262;
    return {
      x1: 300 + Math.cos(angle) * outer,
      y1: 300 + Math.sin(angle) * outer,
      x2: 300 + Math.cos(angle) * inner,
      y2: 300 + Math.sin(angle) * inner,
      major,
    };
  });

  const runes = Array.from({ length: 24 }, (_, index) => ({
    angle: index * 15,
    variant: index % RUNE_PATHS.length,
  }));

  return (
    <svg
      className={`arcane-sigil ${className}`.trim()}
      viewBox="0 0 600 600"
      fill="none"
      aria-hidden="true"
    >
      <g stroke="currentColor">
        <circle cx="300" cy="300" r="288" strokeOpacity="0.2" strokeWidth="1" />
        <circle cx="300" cy="300" r="273" strokeOpacity="0.48" strokeWidth="1.1" strokeDasharray="1 7" />
        {ticks.map((tick, index) => (
          <line
            key={index}
            x1={tick.x1}
            y1={tick.y1}
            x2={tick.x2}
            y2={tick.y2}
            strokeOpacity={tick.major ? 0.52 : 0.24}
            strokeWidth={tick.major ? 1.15 : 0.65}
          />
        ))}
        <circle cx="300" cy="300" r="242" strokeOpacity="0.3" strokeWidth="1" />
        <circle cx="300" cy="300" r="186" strokeOpacity="0.22" strokeWidth="0.8" strokeDasharray="3 5" />
        <circle cx="300" cy="300" r="132" strokeOpacity="0.42" strokeWidth="1" />
        <circle cx="300" cy="300" r="116" strokeOpacity="0.18" strokeWidth="0.8" />
        <path d="M300 12v576M12 300h576" strokeOpacity="0.14" strokeWidth="0.8" />
        <path d="M98 98l404 404M502 98 98 502" strokeOpacity="0.09" strokeWidth="0.7" />
        <path d="M300 14l8 26 26 8-26 8-8 26-8-26-26-8 26-8z" fill="currentColor" fillOpacity="0.56" stroke="none" />
        <path d="M300 518l8 26 26 8-26 8-8 26-8-26-26-8 26-8z" fill="currentColor" fillOpacity="0.56" stroke="none" />
        <path d="M14 300l26-8 8-26 8 26 26 8-26 8-8 26-8-26z" fill="currentColor" fillOpacity="0.56" stroke="none" />
        <path d="M506 300l26-8 8-26 8 26 26 8-26 8-8 26-8-26z" fill="currentColor" fillOpacity="0.56" stroke="none" />
        <path
          d="M300 166l20 114 114 20-114 20-20 114-20-114-114-20 114-20z"
          strokeOpacity="0.48"
          strokeWidth="1"
        />
        <circle cx="300" cy="300" r="38" strokeOpacity="0.55" strokeWidth="1" />
        <circle cx="300" cy="300" r="7" fill="currentColor" fillOpacity="0.8" stroke="none" />
      </g>
      <g
        stroke="currentColor"
        strokeOpacity="0.58"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      >
        {runes.map((rune, index) => (
          <g key={index} transform={`rotate(${rune.angle} 300 300) translate(290 48)`}>
            <RuneGlyph index={rune.variant} />
          </g>
        ))}
      </g>
    </svg>
  );
}

const SHOWERS = {
  hero: [
    { left: "4%", top: "58%", size: 20, dur: 13, delay: -3, drift: 26, glyph: 0, opacity: 0.48, rot: -8 },
    { left: "9%", top: "23%", size: 14, dur: 15, delay: -8, drift: -18, glyph: 4, opacity: 0.34, rot: 6 },
    { left: "14%", top: "72%", size: 16, dur: 17, delay: -11, drift: 22, glyph: 2, opacity: 0.3, rot: -4 },
    { left: "23%", top: "18%", size: 12, dur: 14, delay: -5, drift: 16, glyph: 6, opacity: 0.28, rot: 10 },
    { left: "36%", top: "12%", size: 13, dur: 16, delay: -9, drift: -14, glyph: 3, opacity: 0.26, rot: 4 },
    { left: "72%", top: "16%", size: 16, dur: 15, delay: -6, drift: -20, glyph: 1, opacity: 0.4, rot: 8 },
    { left: "81%", top: "22%", size: 22, dur: 12, delay: -2, drift: -26, glyph: 5, opacity: 0.46, rot: -6 },
    { left: "89%", top: "44%", size: 18, dur: 14, delay: -7, drift: 18, glyph: 7, opacity: 0.42, rot: 6 },
    { left: "93%", top: "70%", size: 15, dur: 18, delay: -12, drift: -16, glyph: 8, opacity: 0.3, rot: -8 },
    { left: "78%", top: "80%", size: 13, dur: 16, delay: -10, drift: 14, glyph: 4, opacity: 0.26, rot: 5 },
    { left: "6%", top: "88%", size: 12, dur: 19, delay: -14, drift: 18, glyph: 3, opacity: 0.22, rot: 8 },
  ],
  about: [
    { left: "3%", top: "26%", size: 16, dur: 16, delay: -4, drift: 20, glyph: 4, opacity: 0.26, rot: 5 },
    { left: "94%", top: "18%", size: 18, dur: 15, delay: -9, drift: -20, glyph: 0, opacity: 0.32, rot: -6 },
    { left: "88%", top: "72%", size: 13, dur: 18, delay: -12, drift: 16, glyph: 6, opacity: 0.22, rot: 8 },
    { left: "47%", top: "86%", size: 12, dur: 20, delay: -15, drift: -14, glyph: 2, opacity: 0.2, rot: -4 },
  ],
  contact: [
    { left: "5%", top: "30%", size: 18, dur: 14, delay: -3, drift: 22, glyph: 0, opacity: 0.4, rot: -6 },
    { left: "11%", top: "68%", size: 14, dur: 17, delay: -10, drift: -16, glyph: 2, opacity: 0.28, rot: 5 },
    { left: "21%", top: "78%", size: 12, dur: 15, delay: -6, drift: 18, glyph: 6, opacity: 0.24, rot: 8 },
    { left: "42%", top: "14%", size: 13, dur: 18, delay: -11, drift: -14, glyph: 3, opacity: 0.25, rot: -4 },
    { left: "58%", top: "84%", size: 14, dur: 16, delay: -9, drift: 16, glyph: 5, opacity: 0.26, rot: 6 },
    { left: "74%", top: "22%", size: 16, dur: 15, delay: -4, drift: -18, glyph: 1, opacity: 0.32, rot: -8 },
    { left: "86%", top: "36%", size: 22, dur: 13, delay: -7, drift: 20, glyph: 7, opacity: 0.4, rot: 5 },
    { left: "91%", top: "70%", size: 16, dur: 17, delay: -12, drift: -16, glyph: 4, opacity: 0.3, rot: -6 },
  ],
};

export function ArcaneCardDecor({ rune = null, crest = true, className = "" }) {
  return (
    <span className={`arcane-card-decor ${className}`.trim()} aria-hidden="true">
      <span className="arcane-card-decor__frame" />
      {["tl", "tr", "br", "bl"].map((position) => (
        <svg
          key={position}
          className={`arcane-card-decor__corner arcane-card-decor__corner--${position}`}
          viewBox="0 0 72 72"
          fill="none"
        >
          <path d="M2 38V16C2 8.268 8.268 2 16 2H38" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" />
          <path
            d="M10 32V18C10 13.582 13.582 10 18 10H32"
            stroke="currentColor"
            strokeWidth="0.8"
            strokeOpacity="0.55"
          />
          <path d="M18 18l4 8 8 4-8 4-4 8-4-8-8-4 8-4z" fill="currentColor" fillOpacity="0.72" />
          <circle cx="28" cy="6" r="1.35" fill="currentColor" />
          <circle cx="6" cy="28" r="1.35" fill="currentColor" />
        </svg>
      ))}
      {crest ? <span className="arcane-card-decor__crest">✦</span> : null}
      {rune !== null && rune !== undefined ? (
        <span className="arcane-card-decor__rune">
          <RuneGlyph index={rune} />
        </span>
      ) : null}
    </span>
  );
}

export function RuneShower({ variant = "hero" }) {
  const items = SHOWERS[variant] || SHOWERS.hero;
  return (
    <div className={`rune-shower rune-shower--${variant}`} aria-hidden="true">
      {items.map((item, index) => (
        <span
          key={index}
          className="rune-shower__glyph"
          style={{
            left: item.left,
            top: item.top,
            width: `${item.size}px`,
            "--glyph-opacity": item.opacity,
            "--glyph-duration": `${item.dur}s`,
            "--glyph-delay": `${item.delay}s`,
            "--glyph-drift": `${item.drift}px`,
            "--glyph-rotate": `${item.rot}deg`,
          }}
        >
          <RuneGlyph index={item.glyph} />
        </span>
      ))}
    </div>
  );
}