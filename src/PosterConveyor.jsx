import { useCallback, useState } from "react";
import ArtifactLightbox from "./ArtifactLightbox";
import "./PosterConveyor.css";

/**
 * A slow rightward "sushi conveyor" of product posters.
 * Two identical sets make the rightward marquee seamless.
 */
export default function PosterConveyor({ posters }) {
  const [active, setActive] = useState(null);
  const close = useCallback(() => setActive(null), []);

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
    <section className="poster-conveyor" aria-label="产品海报：商品海报展示">
      <header className="poster-conveyor__head">
        <div>
          <span className="poster-conveyor__kicker">✦ POSTER GALLERY</span>
          <h4>
            产品海报
            <em>/ PRODUCT POSTERS</em>
          </h4>
        </div>
        <p>沿星轨缓缓向右 · 悬停停驻 · 点击查看大图</p>
      </header>

      <div className="poster-conveyor__viewport">
        <div className="poster-conveyor__track">
          {renderSet(0)}
          {renderSet(1)}
        </div>
        <div className="poster-conveyor__belt" aria-hidden="true" />
      </div>

      <ArtifactLightbox item={active} onClose={close} />
    </section>
  );
}