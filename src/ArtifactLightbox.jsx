import { useEffect } from "react";
import { createPortal } from "react-dom";
import "./ArtifactLightbox.css";

/**
 * Shared full-size preview used by the grimoire plates and the poster conveyor.
 */
export default function ArtifactLightbox({ item, onClose }) {
  useEffect(() => {
    if (!item) return undefined;

    const handleKey = (event) => {
      if (event.key === "Escape") onClose();
    };

    document.addEventListener("keydown", handleKey);
    document.body.classList.add("modal-open");

    return () => {
      document.removeEventListener("keydown", handleKey);
      document.body.classList.remove("modal-open");
    };
  }, [item, onClose]);

  if (!item) return null;

  // Render into <body> so scroll-reveal transforms on ancestors cannot trap
  // the fixed overlay inside a section.
  return createPortal(
    <div
      className="artifact-lightbox"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        className="artifact-lightbox__panel"
        role="dialog"
        aria-modal="true"
        aria-label={item.title}
      >
        <header className="artifact-lightbox__bar">
          <div>
            <span>{item.kicker}</span>
            <h3>{item.title}</h3>
          </div>
          <button
            type="button"
            className="artifact-lightbox__close"
            onClick={onClose}
            aria-label="关闭大图"
          >
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" aria-hidden="true">
              <path
                d="M6 6l12 12M18 6 6 18"
                stroke="currentColor"
                strokeWidth="1.4"
                strokeLinecap="round"
              />
            </svg>
            <span>关闭</span>
          </button>
        </header>

        <div className="artifact-lightbox__media">
          <span className="artifact-lightbox__corner artifact-lightbox__corner--tl" aria-hidden="true" />
          <span className="artifact-lightbox__corner artifact-lightbox__corner--tr" aria-hidden="true" />
          <span className="artifact-lightbox__corner artifact-lightbox__corner--bl" aria-hidden="true" />
          <span className="artifact-lightbox__corner artifact-lightbox__corner--br" aria-hidden="true" />
          <img src={item.src} alt={item.alt || item.title} draggable={false} />
        </div>

        {item.caption ? <p className="artifact-lightbox__caption">{item.caption}</p> : null}
      </section>
    </div>,
    document.body,
  );
}