import gsap from "gsap";

const EASE = "expo.out";
const EASE_SOFT = "power3.out";
const CLEAR = "transform,opacity";

const prefersReducedMotion = () =>
  typeof window !== "undefined" &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * Portfolio entrance choreography — "星图启封 / Rune Unfolding".
 *
 * Theme language:
 *  - star sigils ignite first (scale / rotate stamp-in)
 *  - gold hairlines unfurl from left to right
 *  - headlines rise line-by-line from behind a mask
 *  - cards and copy surface with a soft celestial stagger
 *
 * Implementation notes:
 *  - IntersectionObserver triggers one-shot entrance timelines, so scrolling
 *    itself has no per-frame trigger bookkeeping.
 *  - Only transform / opacity (plus one desktop-only clip-path) are animated.
 *  - Compact (<= 768px) screens keep the same beats with grouped inner
 *    staggers to protect mobile frame pacing.
 *  - clearProps is only used where CSS hover / state transforms must stay free.
 */
export function initPortfolioAnimations() {
  if (typeof window === "undefined") return () => undefined;

  const scope = document.querySelector(".site-shell") || document.documentElement;
  if (!scope) return () => undefined;

  // Reduced motion: leave every revealable element visible, no animation.
  if (prefersReducedMotion()) {
    scope.querySelectorAll("[data-reveal]").forEach((el) => el.classList.add("is-visible"));
    scope.querySelectorAll(".section-label").forEach((el) => el.classList.add("is-lit"));
    return () => undefined;
  }

  let disposed = false;
  let observer = null;
  const observers = [];
  const labels = Array.from(scope.querySelectorAll(".section-label"));
  const isCompact = window.matchMedia("(max-width: 768px)").matches;

  const ctx = gsap.context(() => {
    const $ = (sel, root = scope) => root.querySelector(sel);
    const $$ = (sel, root = scope) => Array.from(root.querySelectorAll(sel));

    const add = (tl, targets, fromVars, toVars, position, clear = false) => {
      if (!targets || targets.length === 0) return;
      const vars = { duration: 0.85, ...toVars };
      if (clear && vars.clearProps === undefined) vars.clearProps = clear;
      tl.fromTo(targets, fromVars, vars, position);
    };

    const computedOpacity = (el, fallback) => {
      const value = parseFloat(window.getComputedStyle(el).opacity);
      return Number.isFinite(value) ? value : fallback;
    };

    /**
     * One-shot scroll entrance powered by IntersectionObserver.
     * `start` mimics ScrollTrigger's "top {start}%" — e.g. 86 means the
     * element begins as its top crosses 86% of the viewport height.
     */
    const reveal = (trigger, start, build, onEnter) => {
      if (!trigger) return null;
      const tl = gsap.timeline({ defaults: { ease: EASE }, paused: true });
      build(tl);
      if (!tl.getChildren().length) {
        tl.kill();
        return null;
      }
      const bottom = Math.max(0, Math.round(((100 - start) / 100) * window.innerHeight));
      const io = new IntersectionObserver(
        (entries, obs) => {
          if (disposed) {
            obs.disconnect();
            return;
          }
          for (const entry of entries) {
            if (!entry.isIntersecting) continue;
            obs.disconnect();
            if (onEnter) onEnter();
            tl.play(0);
            break;
          }
        },
        { rootMargin: `0px 0px -${bottom}px 0px`, threshold: 0 },
      );
      io.observe(trigger);
      observers.push(io);
      return tl;
    };

    /* ---------- 0. Navigation: compass wakes up ---------- */
    const nav = $(".nav");
    if (nav) {
      const tl = gsap.timeline({ defaults: { ease: EASE_SOFT }, delay: 0.05 });
      add(tl, [nav], { y: -18, opacity: 0 }, { y: 0, opacity: 1, duration: 0.9 }, 0, CLEAR);
      add(
        tl,
        $$(".brand__mark", nav),
        { scale: 0.55, rotation: -80, opacity: 0 },
        { scale: 1, rotation: 0, opacity: 1, duration: 1.05, ease: "back.out(1.8)" },
        0.16,
        CLEAR,
      );
      add(
        tl,
        $$(".brand__text, .nav-contact, .menu-toggle", nav),
        { y: -10, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.75, stagger: 0.07 },
        0.22,
        CLEAR,
      );
      add(
        tl,
        $$(".nav-links", nav),
        { y: -10, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.8 },
        0.28,
        CLEAR,
      );
    }

    /* ---------- 1. Hero opening: night sky unfolds ---------- */
    const hero = $(".hero");
    if (hero) {
      const tl = gsap.timeline({ defaults: { ease: EASE }, delay: 0.04 });
      const heroVideo = $(".hero__video", hero);

      if (isCompact) {
        // Compact hero keeps the signature line-mask headline and core beats
        // while grouping decorative layers to protect first-load frame pacing.
        if (heroVideo) {
          add(tl, [heroVideo], { opacity: 0 }, { opacity: 0.76, duration: 1.2, ease: "power2.out" }, 0);
        }
        add(tl, $$(".hero__eyebrow", hero), { y: 18, opacity: 0 }, { y: 0, opacity: 1, duration: 0.75 }, 0.14);
        add(tl, $$(".hero__intro", hero), { y: 20, opacity: 0 }, { y: 0, opacity: 1, duration: 0.8 }, 0.24);
        add(
          tl,
          $$(".hero-line > span", hero),
          { yPercent: 115, opacity: 0 },
          { yPercent: 0, opacity: 1, duration: 1.05, stagger: 0.1, ease: "expo.out" },
          0.34,
        );
        add(tl, $$(".hero__script", hero), { y: 18, opacity: 0, rotation: -2 }, { y: 0, opacity: 1, rotation: -2, duration: 0.8 }, 0.62);
        add(
          tl,
          $$(".hero__stamp", hero),
          { y: 14, opacity: 0, scale: 0.9, rotation: -1.2 },
          { y: 0, opacity: 1, scale: 1, rotation: -1.2, duration: 0.8, ease: "back.out(1.7)" },
          0.7,
        );
        add(tl, $$(".hero__lead", hero), { y: 16, opacity: 0 }, { y: 0, opacity: 1, duration: 0.78 }, 0.76);
        add(tl, $$(".hero__actions", hero), { y: 16, opacity: 0 }, { y: 0, opacity: 1, duration: 0.78 }, 0.86, CLEAR);
        add(tl, $$(".hero__foot", hero), { y: 12, opacity: 0 }, { y: 0, opacity: 1, duration: 0.78 }, 0.98, CLEAR);
        add(tl, $$(".hero__side-note", hero), { opacity: 0 }, { opacity: 1, duration: 1.0 }, 1.06);
      } else {
        if (heroVideo) {
          add(
            tl,
            [heroVideo],
            { opacity: 0, scale: 1.08 },
            { opacity: 0.76, scale: 1.015, duration: 1.9, ease: "power2.out" },
            0,
          );
        }
        add(tl, $$(".hero__wash", hero), { opacity: 0 }, { opacity: 1, duration: 1.4, ease: "power1.out" }, 0.05);
        add(tl, $$(".hero__cosmos", hero), { opacity: 0 }, { opacity: 1, duration: 1.9, ease: "power1.out" }, 0.05);
        add(
          tl,
          $$(".hero__grid span", hero),
          { scaleY: 0, opacity: 0, transformOrigin: "50% 0%" },
          { scaleY: 1, opacity: 1, duration: 1.35, stagger: 0.08 },
          0.12,
        );
        add(tl, $$(".rune-shower--hero", hero), { opacity: 0 }, { opacity: 1, duration: 1.8, ease: "power1.out" }, 0.3);

        add(
          tl,
          $$(".hero__eyebrow span", hero),
          { y: 16, opacity: 0 },
          { y: 0, opacity: 1, duration: 0.75, stagger: 0.1 },
          0.22,
        );
        add(tl, $$(".hero__intro-name", hero), { y: 22, opacity: 0 }, { y: 0, opacity: 1, duration: 0.9 }, 0.36);
        add(tl, $$(".hero__intro-role", hero), { y: 16, opacity: 0 }, { y: 0, opacity: 1, duration: 0.8 }, 0.44);
        add(
          tl,
          $$(".hero-line > span", hero),
          { yPercent: 115, opacity: 0 },
          { yPercent: 0, opacity: 1, duration: 1.18, stagger: 0.13, ease: "expo.out" },
          0.44,
        );
        add(
          tl,
          $$(".hero__script", hero),
          { y: 22, opacity: 0, rotation: -2 },
          { y: 0, opacity: 1, rotation: -2, duration: 0.9 },
          0.78,
        );
        add(
          tl,
          $$(".hero__stamp", hero),
          { y: 16, opacity: 0, scale: 0.9, rotation: -1.2 },
          { y: 0, opacity: 1, scale: 1, rotation: -1.2, duration: 0.85, ease: "back.out(1.7)" },
          0.86,
        );
        add(tl, $$(".hero__lead", hero), { y: 18, opacity: 0 }, { y: 0, opacity: 1, duration: 0.85 }, 0.94);
        add(
          tl,
          $$(".hero__actions .hero__action", hero),
          { y: 18, opacity: 0, scale: 0.96 },
          { y: 0, opacity: 1, scale: 1, duration: 0.8, stagger: 0.1 },
          1.04,
          CLEAR,
        );
        add(
          tl,
          $$(".hero__chapter > span", hero),
          { y: 12, opacity: 0 },
          { y: 0, opacity: 1, duration: 0.75, stagger: 0.07 },
          1.18,
        );
        add(
          tl,
          $$(".hero__chapter i", hero),
          { scaleX: 0, opacity: 0 },
          { scaleX: 1, opacity: 1, duration: 0.9, transformOrigin: "left center" },
          1.24,
        );
        add(tl, $$(".hero__scroll", hero), { y: 14, opacity: 0 }, { y: 0, opacity: 1, duration: 0.8 }, 1.24);
        add(tl, $$(".hero__side-note", hero), { opacity: 0 }, { opacity: 1, duration: 1.1 }, 1.28);
      }
    }

    /* ---------- 2. Ambient section sigils drift into view ---------- */
    $$(".section-decor").forEach((decor) => {
      const section = decor.closest(".section") || scope;
      reveal(section, 64, (tl) => {
        add(tl, [decor], { opacity: 0 }, { opacity: computedOpacity(decor, 0.35), duration: 1.8, ease: "power2.out" }, 0, "opacity");
      });
    });

    /* ---------- 3. Section labels: star ignite + hairline unfurl ---------- */
    labels.forEach((label) => {
      if (isCompact) {
        // The gold hairline still unfurls via CSS on .is-lit; the label rides
        // in as one block so mobile only animates one element per label.
        reveal(
          label,
          88,
          (tl) => {
            add(tl, [label], { y: 20, opacity: 0 }, { y: 0, opacity: 1, duration: 0.8 }, 0);
          },
          () => label.classList.add("is-lit"),
        );
        return;
      }
      reveal(
        label,
        88,
        (tl) => {
          add(
            tl,
            $$(".section-label__star", label),
            { scale: 0, rotation: -90, opacity: 0 },
            { scale: 1, rotation: 0, opacity: 1, duration: 0.85, ease: "back.out(2.4)" },
            0,
          );
          add(
            tl,
            $$(".section-label__index > span:not(.section-label__star)", label),
            { y: 16, opacity: 0 },
            { y: 0, opacity: 1, duration: 0.8, stagger: 0.08 },
            0.05,
          );
          add(
            tl,
            $$(".section-label__index i", label),
            { scaleX: 0, opacity: 0 },
            { scaleX: 1, opacity: 1, duration: 0.95, transformOrigin: "left center" },
            0.15,
          );
          add(tl, $$(".section-label__chapter", label), { x: 14, opacity: 0 }, { x: 0, opacity: 1, duration: 0.8 }, 0.22);
          add(tl, $$(":scope > p", label), { y: 10, opacity: 0 }, { y: 0, opacity: 1, duration: 0.8 }, 0.24);
        },
        () => label.classList.add("is-lit"),
      );
    });

    /* ---------- 4. About: portrait, statement, dossier cards, timeline ---------- */
    const portrait = $(".about__portrait");
    if (portrait) {
      reveal(portrait, 82, (tl) => {
        if (isCompact) {
          add(tl, [portrait], { y: 44, opacity: 0 }, { y: 0, opacity: 1, duration: 0.95 }, 0, CLEAR);
          return;
        }
        add(tl, [portrait], { y: 54, opacity: 0, scale: 0.95 }, { y: 0, opacity: 1, scale: 1, duration: 1.15 }, 0, CLEAR);
        const orbit = $(".about__portrait-orbit", portrait);
        if (orbit) {
          add(
            tl,
            [orbit],
            { opacity: 0 },
            { opacity: computedOpacity(orbit, 0.55), duration: 1.5, ease: "power2.out" },
            0.15,
            "opacity",
          );
        }
        add(
          tl,
          $$(".about__portrait-frame", portrait),
          { clipPath: "inset(0 0 100% 0)" },
          { clipPath: "inset(0 0 0% 0)", duration: 1.25, ease: "expo.out" },
          0.08,
          "clipPath",
        );
        add(
          tl,
          $$(".about__portrait-meta span", portrait),
          { y: 14, opacity: 0 },
          { y: 0, opacity: 1, duration: 0.7, stagger: 0.1 },
          0.55,
        );
      });
    }

    const statement = $(".about__statement");
    if (statement) {
      reveal(statement, 82, (tl) => {
        const lineBits = $$(".reveal-line > *", statement);
        if (lineBits.length) {
          add(
            tl,
            lineBits,
            { yPercent: 118, opacity: 0 },
            { yPercent: 0, opacity: 1, duration: isCompact ? 1.0 : 1.12, stagger: isCompact ? 0.09 : 0.12, ease: "expo.out" },
            0,
            CLEAR,
          );
        } else {
          add(tl, [statement], { y: 50, opacity: 0 }, { y: 0, opacity: 1, duration: 1.1 }, 0);
        }
      });
    }

    const summary = $(".about__summary");
    if (summary) {
      reveal(summary, 84, (tl) => {
        if (isCompact) {
          add(
            tl,
            $$(".summary-card", summary),
            { y: 34, opacity: 0 },
            { y: 0, opacity: 1, duration: 0.85, stagger: 0.1 },
            0,
            CLEAR,
          );
          return;
        }
        add(
          tl,
          $$(".summary-card", summary),
          { y: 42, opacity: 0, scale: 0.975 },
          { y: 0, opacity: 1, scale: 1, duration: 0.95, stagger: 0.14 },
          0,
          CLEAR,
        );
        add(
          tl,
          $$(".summary-card__index", summary),
          { scale: 0.4, rotation: -45, opacity: 0 },
          { scale: 1, rotation: 0, opacity: 1, duration: 0.8, ease: "back.out(2)", stagger: 0.14 },
          0.12,
        );
        add(
          tl,
          $$(".summary-card h3", summary),
          { y: 15, opacity: 0 },
          { y: 0, opacity: 1, duration: 0.72, stagger: 0.14 },
          0.2,
        );
        add(
          tl,
          $$(".summary-card p", summary),
          { y: 13, opacity: 0 },
          { y: 0, opacity: 1, duration: 0.72, stagger: 0.14 },
          0.28,
        );
      });
    }

    const details = $(".about__details");
    if (details) {
      reveal(details, 88, (tl) => {
        if (isCompact) {
          add(tl, [details], { y: 22, opacity: 0 }, { y: 0, opacity: 1, duration: 0.85 }, 0);
          return;
        }
        add(tl, $$(":scope > *", details), { y: 24, opacity: 0 }, { y: 0, opacity: 1, duration: 0.85, stagger: 0.12 }, 0);
        add(tl, $$("span, small", details), { y: 9, opacity: 0 }, { y: 0, opacity: 1, duration: 0.65, stagger: 0.05 }, 0.16);
      });
    }

    const aboutTimeline = $(".about__timeline");
    if (aboutTimeline) {
      reveal(aboutTimeline, 88, (tl) => {
        if (isCompact) {
          add(tl, [aboutTimeline], { y: 22, opacity: 0 }, { y: 0, opacity: 1, duration: 0.9 }, 0);
          return;
        }
        add(
          tl,
          $$(":scope > div", aboutTimeline),
          { y: 28, opacity: 0 },
          { y: 0, opacity: 1, duration: 0.9, stagger: 0.13 },
          0,
        );
        add(tl, $$("span", aboutTimeline), { x: -12, opacity: 0 }, { x: 0, opacity: 1, duration: 0.7, stagger: 0.11 }, 0.12);
        add(tl, $$("p", aboutTimeline), { y: 14, opacity: 0 }, { y: 0, opacity: 1, duration: 0.75, stagger: 0.11 }, 0.2);
        add(tl, $$("small", aboutTimeline), { y: 10, opacity: 0 }, { y: 0, opacity: 1, duration: 0.7, stagger: 0.11 }, 0.26);
      });
    }

    /* ---------- 5. Work: heading, card stack, boards ---------- */
    const workHeading = $(".work__heading");
    if (workHeading) {
      reveal(workHeading, 85, (tl) => {
        if (isCompact) {
          add(tl, [workHeading], { y: 34, opacity: 0 }, { y: 0, opacity: 1, duration: 0.95 }, 0);
          return;
        }
        add(tl, $$("h2", workHeading), { y: 58, opacity: 0 }, { y: 0, opacity: 1, duration: 1.15 }, 0);
        add(tl, $$("h2 span", workHeading), { y: 16, opacity: 0 }, { y: 0, opacity: 1, duration: 0.8 }, 0.2);
        add(tl, $$(":scope > p", workHeading), { y: 24, opacity: 0 }, { y: 0, opacity: 1, duration: 0.9 }, 0.25);
      });
    }

    const stack = $(".work-stack");
    if (stack) {
      reveal(stack, 82, (tl) => {
        const stage = $$(".work-stack__stage", stack);
        const controls = $(".work-stack__controls", stack);
        const caption = $(".work-stack__caption", stack);
        if (isCompact) {
          add(tl, stage, { y: 40, opacity: 0 }, { y: 0, opacity: 1, duration: 0.95 }, 0, CLEAR);
          if (controls) add(tl, [controls], { y: 14, opacity: 0 }, { y: 0, opacity: 1, duration: 0.7 }, 0.46);
          if (caption) add(tl, [caption], { y: 18, opacity: 0 }, { y: 0, opacity: 1, duration: 0.8 }, 0.3, CLEAR);
          return;
        }
        add(tl, stage, { y: 58, opacity: 0, scale: 0.94 }, { y: 0, opacity: 1, scale: 1, duration: 1.2 }, 0, CLEAR);
        if (controls) {
          add(tl, $$(".work-stack__nav", controls), { y: 16, opacity: 0 }, { y: 0, opacity: 1, duration: 0.78 }, 0.52);
          add(tl, $$(".work-stack__dots", controls), { y: 16, opacity: 0 }, { y: 0, opacity: 1, duration: 0.78 }, 0.6);
        }
        if (caption) {
          const head = caption.firstElementChild;
          if (head) {
            add(tl, [head], { y: 22, opacity: 0 }, { y: 0, opacity: 1, duration: 0.85 }, 0.34);
          }
          add(tl, $$(":scope > p", caption), { y: 16, opacity: 0 }, { y: 0, opacity: 1, duration: 0.8 }, 0.52);
          add(
            tl,
            $$(".project__metrics span", caption),
            { y: 10, opacity: 0 },
            { y: 0, opacity: 1, duration: 0.68, stagger: 0.07 },
            0.64,
          );
        }
      });
    }

    $$(".project-boards").forEach((boards) => {
      const head = $(".project-boards__head", boards);
      if (!head) return;
      reveal(head, 86, (tl) => {
        if (isCompact) {
          add(tl, [head], { y: 30, opacity: 0 }, { y: 0, opacity: 1, duration: 0.9 }, 0);
          return;
        }
        add(tl, $$(":scope > div > span", head), { y: 14, opacity: 0 }, { y: 0, opacity: 1, duration: 0.7 }, 0);
        add(tl, $$("h3", head), { y: 34, opacity: 0 }, { y: 0, opacity: 1, duration: 1.05 }, 0.06);
        add(tl, $$("h3 em", head), { y: 14, opacity: 0 }, { y: 0, opacity: 1, duration: 0.8 }, 0.22);
        add(tl, $$(":scope > p", head), { y: 18, opacity: 0 }, { y: 0, opacity: 1, duration: 0.8 }, 0.28);
      });
    });

    /* ---------- 6. Capabilities: intro, liquid cards, toolkit ---------- */
    const capabilitiesIntro = $(".capabilities__intro");
    if (capabilitiesIntro) {
      reveal(capabilitiesIntro, 85, (tl) => {
        if (isCompact) {
          add(tl, [capabilitiesIntro], { y: 34, opacity: 0 }, { y: 0, opacity: 1, duration: 0.95 }, 0);
          return;
        }
        add(tl, $$("h2", capabilitiesIntro), { y: 58, opacity: 0 }, { y: 0, opacity: 1, duration: 1.15 }, 0);
        add(tl, $$("h2 span", capabilitiesIntro), { y: 16, opacity: 0 }, { y: 0, opacity: 1, duration: 0.8 }, 0.2);
        add(tl, $$(":scope > p", capabilitiesIntro), { y: 24, opacity: 0 }, { y: 0, opacity: 1, duration: 0.9 }, 0.25);
      });
    }

    $$(".capability-card").forEach((card, index) => {
      reveal(card, 86, (tl) => {
        if (isCompact) {
          // Each card still enters on its own; inner glow/text ride together to
          // avoid re-rasterising the liquid layers for staggered micro-steps.
          add(tl, [card], { y: 38, opacity: 0 }, { y: 0, opacity: 1, duration: 0.85 }, 0, CLEAR);
          return;
        }
        const offset = (index % 4) * 0.07;
        add(
          tl,
          [card],
          { y: 50, opacity: 0, scale: 0.96 },
          { y: 0, opacity: 1, scale: 1, duration: 1.05 },
          offset,
          CLEAR,
        );
        add(
          tl,
          $$(".capability-card__diagram", card),
          { y: 18, opacity: 0, scale: 0.86, rotation: -4 },
          { y: 0, opacity: 1, scale: 1, rotation: 0, duration: 1.1 },
          offset + 0.18,
        );
        add(tl, $$(".capability-card__top", card), { y: 12, opacity: 0 }, { y: 0, opacity: 1, duration: 0.75 }, offset + 0.22);
        add(tl, $$(".capability-card__mark", card), { y: 10, opacity: 0 }, { y: 0, opacity: 1, duration: 0.72 }, offset + 0.28);
        add(tl, $$("h3", card), { y: 18, opacity: 0 }, { y: 0, opacity: 1, duration: 0.8 }, offset + 0.34);
        add(tl, $$("em", card), { y: 14, opacity: 0 }, { y: 0, opacity: 1, duration: 0.75 }, offset + 0.4);
        add(
          tl,
          $$(".border-glow-inner > p", card),
          { y: 14, opacity: 0 },
          { y: 0, opacity: 1, duration: 0.8 },
          offset + 0.46,
        );
        add(
          tl,
          $$(".capability-card__tags span", card),
          { y: 10, opacity: 0, scale: 0.92 },
          { y: 0, opacity: 1, scale: 1, duration: 0.65, stagger: 0.055 },
          offset + 0.54,
        );
        add(tl, $$(".capability-card__ghost", card), { opacity: 0 }, { opacity: 1, duration: 1.1 }, offset + 0.24);
      });
    });

    const toolStrip = $(".tool-strip");
    if (toolStrip) {
      reveal(toolStrip, 90, (tl) => {
        if (isCompact) {
          add(tl, [toolStrip], { y: 20, opacity: 0 }, { y: 0, opacity: 1, duration: 0.85 }, 0);
          return;
        }
        add(tl, $$(":scope > span", toolStrip), { y: 12, opacity: 0 }, { y: 0, opacity: 1, duration: 0.75 }, 0);
        add(tl, $$(":scope > div", toolStrip), { opacity: 0 }, { opacity: 1, duration: 0.8 }, 0.1);
        add(
          tl,
          $$(":scope > div > span", toolStrip),
          { x: 10, opacity: 0 },
          { x: 0, opacity: 1, duration: 0.65, stagger: 0.055 },
          0.16,
        );
        add(
          tl,
          $$(":scope > div > i", toolStrip),
          { scale: 0, opacity: 0 },
          { scale: 1, opacity: 1, duration: 0.5, stagger: 0.055, ease: "back.out(2)" },
          0.2,
        );
      });
    }

    /* ---------- 7. Contact: portal, headline lines, actions, footer ---------- */
    const contact = $(".contact");
    if (contact && !isCompact) {
      reveal(contact, 62, (tl) => {
        const portalGlow = $(".contact__portal-glow", contact);
        if (portalGlow) {
          add(
            tl,
            [portalGlow],
            { opacity: 0, scale: 0.82 },
            { opacity: 1, scale: 1, duration: 1.7, ease: "power2.out" },
            0,
            "transform,opacity",
          );
        }
        const rings = $$(".contact__portal-ring", contact);
        if (rings.length) {
          const ringBases = rings.map((el) => computedOpacity(el, 0.4));
          tl.fromTo(
            rings,
            { opacity: 0 },
            {
              opacity: (i) => ringBases[i],
              duration: 1.8,
              ease: "power2.out",
              stagger: 0.12,
              clearProps: "opacity",
            },
            0.1,
          );
        }
        add(tl, $$(".contact__glow", contact), { opacity: 0 }, { opacity: 1, duration: 1.9, ease: "power2.out" }, 0.05);
        add(tl, $$(".contact__threads", contact), { opacity: 0 }, { opacity: 1, duration: 1.8, ease: "power2.out" }, 0.15);
        add(
          tl,
          $$(".rune-shower--contact", contact),
          { opacity: 0 },
          { opacity: 1, duration: 1.6, ease: "power1.out" },
          0.25,
        );
      });
    }

    const contactTop = $(".contact__top");
    if (contactTop) {
      reveal(contactTop, 88, (tl) => {
        if (isCompact) {
          add(tl, [contactTop], { y: 14, opacity: 0 }, { y: 0, opacity: 1, duration: 0.8 }, 0);
        } else {
          add(tl, $$(":scope > div", contactTop), { y: 14, opacity: 0 }, { y: 0, opacity: 1, duration: 0.8 }, 0);
          add(tl, $$(":scope > span:last-child", contactTop), { y: 14, opacity: 0 }, { y: 0, opacity: 1, duration: 0.8 }, 0.1);
        }
      });
    }

    const contactMain = $(".contact__main");
    if (contactMain) {
      reveal(contactMain, 78, (tl) => {
        add(tl, $$(".contact__kicker", contactMain), { y: 24, opacity: 0 }, { y: 0, opacity: 1, duration: 1.0 }, 0);
        const contactHeading = $("h2", contactMain);
        if (contactHeading) {
          const lines = $$(".reveal-line > *", contactHeading);
          if (lines.length) {
            add(
              tl,
              lines,
              { yPercent: 118, opacity: 0 },
              { yPercent: 0, opacity: 1, duration: isCompact ? 1.0 : 1.18, stagger: isCompact ? 0.09 : 0.12, ease: "expo.out" },
              0.16,
              CLEAR,
            );
          } else {
            add(tl, [contactHeading], { y: 60, opacity: 0 }, { y: 0, opacity: 1, duration: 1.15 }, 0.16);
          }
        }
      });
    }

    const contactActions = $(".contact__actions");
    if (contactActions) {
      reveal(contactActions, 90, (tl) => {
        if (isCompact) {
          add(tl, [contactActions], { y: 18, opacity: 0 }, { y: 0, opacity: 1, duration: 0.8 }, 0);
          return;
        }
        add(tl, $$(".contact__mail", contactActions), { y: 22, opacity: 0 }, { y: 0, opacity: 1, duration: 0.85 }, 0);
        add(
          tl,
          $$(".contact__resume", contactActions),
          { y: 22, opacity: 0, scale: 0.96 },
          { y: 0, opacity: 1, scale: 1, duration: 0.85, ease: "back.out(1.4)" },
          0.12,
        );
      });
    }

    const footer = $(".footer");
    if (footer) {
      reveal(footer, 92, (tl) => {
        if (isCompact) {
          add(tl, [footer], { y: 20, opacity: 0 }, { y: 0, opacity: 1, duration: 0.85 }, 0);
          return;
        }
        add(tl, $$(".footer__col", footer), { y: 26, opacity: 0 }, { y: 0, opacity: 1, duration: 0.85, stagger: 0.13 }, 0);
        add(
          tl,
          $$(".footer__label, .footer__name, .footer__identity small, .footer__tel, .footer__loc, .footer__copy", footer),
          { y: 10, opacity: 0 },
          { y: 0, opacity: 1, duration: 0.68, stagger: 0.045 },
          0.16,
        );
      });
    }

    /* ---------- 8. Lazy-mounted tome + poster conveyor ---------- */
    const animatedLazy = new WeakSet();

    const setupTome = (tome) => {
      reveal(tome, 84, (tl) => {
        if (isCompact) {
          add(tl, [tome], { y: 44, opacity: 0 }, { y: 0, opacity: 1, duration: 0.95 }, 0, CLEAR);
          return;
        }
        add(tl, [tome], { y: 62, opacity: 0, scale: 0.94 }, { y: 0, opacity: 1, scale: 1, duration: 1.25 }, 0, CLEAR);
        const aura = $(".tome-stage__aura", tome);
        if (aura) {
          add(tl, [aura], { opacity: 0 }, { opacity: 1, duration: 1.5, ease: "power2.out" }, 0.1);
        }
        add(
          tl,
          $$(".tome-controls, .tome-hints", tome),
          { y: 20, opacity: 0 },
          { y: 0, opacity: 1, duration: 0.82, stagger: 0.12 },
          0.48,
        );
      });
    };

    const setupConveyor = (conveyor) => {
      reveal(conveyor, 84, (tl) => {
        const head = $(".poster-conveyor__head", conveyor);
        const kicker = $(".poster-conveyor__kicker", conveyor);
        const viewport = $(".poster-conveyor__viewport", conveyor);
        if (isCompact) {
          if (kicker) add(tl, [kicker], { y: 16, opacity: 0 }, { y: 0, opacity: 1, duration: 0.75 }, 0);
          if (head) add(tl, [head], { y: 20, opacity: 0 }, { y: 0, opacity: 1, duration: 0.8 }, 0.06);
          if (viewport) add(tl, [viewport], { y: 24, opacity: 0 }, { y: 0, opacity: 1, duration: 0.9 }, 0.2, CLEAR);
          return;
        }
        add(
          tl,
          $$(".poster-conveyor__kicker, .poster-conveyor__head h4, .poster-conveyor__head > p", conveyor),
          { y: 22, opacity: 0 },
          { y: 0, opacity: 1, duration: 0.82, stagger: 0.1 },
          0,
        );
        if (viewport) {
          add(tl, [viewport], { y: 32, opacity: 0 }, { y: 0, opacity: 1, duration: 1.0 }, 0.24, CLEAR);
        }
        add(tl, $$(".poster-conveyor__belt", conveyor), { scaleX: 0, opacity: 0 }, { scaleX: 1, opacity: 1, duration: 1.1 }, 0.3, CLEAR);
        add(
          tl,
          $$(".poster-conveyor__set:first-child .poster-card", conveyor),
          { y: 26, opacity: 0, scale: 0.93 },
          { y: 0, opacity: 1, scale: 1, duration: 0.85, stagger: 0.065 },
          0.4,
          CLEAR,
        );
      });
    };

    const setupLazyTargets = () => {
      if (disposed) return;
      scope.querySelectorAll(".tome-showcase").forEach((tome) => {
        if (animatedLazy.has(tome)) return;
        animatedLazy.add(tome);
        ctx.add(() => setupTome(tome));
      });
      scope.querySelectorAll(".poster-conveyor").forEach((conveyor) => {
        if (animatedLazy.has(conveyor)) return;
        animatedLazy.add(conveyor);
        ctx.add(() => setupConveyor(conveyor));
      });
    };

    observer = new MutationObserver(() => setupLazyTargets());
    observer.observe(scope, { childList: true, subtree: true });
    setupLazyTargets();
  }, scope);

  return () => {
    disposed = true;
    observer?.disconnect();
    observers.forEach((io) => io.disconnect());
    observers.length = 0;
    labels.forEach((label) => label.classList.remove("is-lit"));
    ctx.revert();
  };
}