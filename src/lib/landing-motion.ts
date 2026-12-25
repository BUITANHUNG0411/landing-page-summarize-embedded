/**
 * Motion for the landing page, using Motion's DOM API so the page ships no
 * framework JavaScript. Every effect is additive: the markup Astro builds is
 * already the finished state, and this file only adds the movement on top.
 *
 * The patterns are the ones in docs/03-MOTION.md and the values come from
 * src/lib/motion.ts.
 */
import { animate, hover, inView } from "motion";

import { duration, ease, spring, stagger } from "@/lib/motion";

/** Nothing moves when the reader asked for no motion. */
function motionEnabled(): boolean {
  return document.documentElement.dataset.motion !== "off";
}

/** Elements already handled, so a second run does not restart them. */
const applied = new WeakSet<Element>();

function reveal(element: Element, delay = 0): void {
  if (applied.has(element)) return;
  applied.add(element);
  animate(
    element,
    { opacity: [0, 1], transform: ["translateY(20px)", "translateY(0px)"] },
    { duration: duration.base, ease: ease.out, delay },
  );
}

function setUpReveals(): void {
  document.querySelectorAll("[data-reveal]").forEach((element) => {
    if (applied.has(element)) return;
    inView(element, () => reveal(element), { amount: 0.2 });
  });

  document.querySelectorAll("[data-stagger-group]").forEach((group) => {
    const children = Array.from(group.children);
    if (children.length === 0 || children.every((child) => applied.has(child))) {
      return;
    }
    inView(
      group,
      () => {
        // At most eight elements carry a stagger; the rest arrive together.
        children.forEach((child, index) =>
          reveal(child, Math.min(index, 7) * stagger),
        );
      },
      { amount: 0.1 },
    );
  });
}

function setUpCountUp(): void {
  document.querySelectorAll<HTMLElement>("[data-count-up]").forEach((element) => {
    if (applied.has(element)) return;
    const target = Number(element.dataset.countUp);
    if (!Number.isFinite(target)) return;
    inView(
      element,
      () => {
        if (applied.has(element)) return;
        applied.add(element);
        animate(0, target, {
          duration: duration.slow,
          ease: ease.out,
          onUpdate: (latest) => {
            element.textContent = String(Math.round(latest));
          },
        });
      },
      { amount: 0.6 },
    );
  });
}

function setUpRingDraw(): void {
  document
    .querySelectorAll<SVGCircleElement>("[data-coverage-ring]")
    .forEach((ring) => {
      if (applied.has(ring)) return;
      const filled = Number(ring.dataset.filled);
      if (!Number.isFinite(filled) || filled === 0) return;
      ring.style.strokeDashoffset = String(filled);
      inView(
        ring,
        () => {
          if (applied.has(ring)) return;
          applied.add(ring);
          animate(
            ring,
            { strokeDashoffset: [filled, 0] },
            { duration: duration.story, ease: ease.out },
          );
        },
        { amount: 0.6 },
      );
    });
}

/** Hover lift plus a small tilt, on anything marked as a card. */
function setUpCards(): void {
  const coarse = window.matchMedia("(pointer: coarse)").matches;

  document.querySelectorAll<HTMLElement>("[data-lesson-card]").forEach((card) => {
    if (applied.has(card)) return;
    applied.add(card);

    hover(card, () => {
      if (!motionEnabled()) return;
      animate(card, { y: -4, boxShadow: "var(--elev-raised)" }, spring.soft);
      return () => {
        animate(
          card,
          { y: 0, rotateX: 0, rotateY: 0, boxShadow: "var(--elev-low)" },
          spring.soft,
        );
      };
    });

    if (coarse) return;

    let frame = 0;
    card.addEventListener("pointermove", (event) => {
      if (!motionEnabled() || frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        const box = card.getBoundingClientRect();
        const x = (event.clientX - box.left) / box.width - 0.5;
        const y = (event.clientY - box.top) / box.height - 0.5;
        animate(card, { rotateX: -y * 7, rotateY: x * 7 }, spring.soft);
      });
    });
  });
}

/** The hero: the chain of blocks travels into the chip, then the LED lights. */
function setUpHero(): void {
  const scene = document.querySelector<SVGSVGElement>("[data-hero-scene]");
  if (!scene || applied.has(scene)) return;
  applied.add(scene);

  const path = scene.querySelector<SVGPathElement>("[data-hero-path]");
  const chip = scene.querySelector<SVGGElement>("[data-hero-chip]");
  const led = scene.querySelector<SVGGElement>("[data-hero-led]");
  const blocks = Array.from(
    scene.querySelectorAll<SVGGElement>("[data-hero-block]"),
  );

  if (chip) {
    animate(
      chip,
      { opacity: [0, 1], scale: [0.94, 1] },
      { duration: duration.base, ease: ease.out },
    );
  }

  if (path) {
    const length = path.getTotalLength();
    animate(
      path,
      { opacity: [0, 1], strokeDashoffset: [length, 0] },
      { duration: duration.story, ease: ease.out },
    );
  }

  // Each block starts where the one before it sits, so the chain looks like it
  // is travelling forward along the curve.
  blocks.forEach((block, index) => {
    const from = blocks[Math.max(0, index - 1)];
    const dx = Number(from.dataset.heroX) - Number(block.dataset.heroX);
    const dy = Number(from.dataset.heroY) - Number(block.dataset.heroY);
    animate(
      block,
      {
        opacity: [0, 1],
        transform: [
          `translate(${dx}px, ${dy}px) scale(0.7)`,
          "translate(0px, 0px) scale(1)",
        ],
      },
      { duration: duration.base, ease: ease.out, delay: 0.25 + index * 0.09 },
    );
  });

  if (led) {
    animate(
      led,
      { opacity: [0, 1], scale: [0.4, 1] },
      { duration: duration.slow, ease: ease.out, delay: 1.05 },
    );
  }

  // Tilt the whole scene with the cursor, on pointer devices only.
  const stage = scene.parentElement;
  if (!stage || window.matchMedia("(pointer: coarse)").matches) return;

  let frame = 0;
  stage.addEventListener("pointermove", (event) => {
    if (!motionEnabled() || frame) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      const box = stage.getBoundingClientRect();
      const x = (event.clientX - box.left) / box.width - 0.5;
      const y = (event.clientY - box.top) / box.height - 0.5;
      animate(scene, { rotateX: -y * 6, rotateY: x * 6 }, spring.soft);
    });
  });
  stage.addEventListener("pointerleave", () => {
    animate(scene, { rotateX: 0, rotateY: 0 }, spring.soft);
  });
}

function start(): void {
  if (!motionEnabled()) return;
  setUpHero();
  setUpReveals();
  setUpCountUp();
  setUpRingDraw();
  setUpCards();
}

start();
document.addEventListener("astro:page-load", start);

// Re-run when the reader turns motion back on part-way through a visit.
window.addEventListener("prefs:change", start);
