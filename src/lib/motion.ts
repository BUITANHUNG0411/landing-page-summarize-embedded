/**
 * Motion tokens. Every animation on the site uses these names and never its
 * own numbers. The matching CSS variables live in src/styles/global.css.
 * See docs/03-MOTION.md.
 */
import type { Transition, Variants } from "motion/react";

/** Seconds, to match Motion's unit. */
export const duration = {
  instant: 0.12,
  fast: 0.2,
  base: 0.35,
  slow: 0.5,
  story: 0.8,
} as const;

export const ease = {
  out: [0.22, 1, 0.36, 1],
  inOut: [0.65, 0, 0.35, 1],
} as const;

export const spring = {
  soft: { type: "spring", stiffness: 260, damping: 30 },
  flip: { type: "spring", stiffness: 200, damping: 24 },
} as const satisfies Record<string, Transition>;

/** Seconds between two elements of the same group appearing. */
export const stagger = 0.06;

/** Pixels an element slides on entry. */
export const distance = { reveal: 20 } as const;

/** Reveal: fade in and slide up, once on entering the viewport. */
export const revealVariants: Variants = {
  hidden: { opacity: 0, y: distance.reveal },
  shown: {
    opacity: 1,
    y: 0,
    transition: { duration: duration.base, ease: ease.out },
  },
};

/** Stagger reveal: the parent of a group of reveal children. */
export const staggerContainer: Variants = {
  hidden: {},
  shown: { transition: { staggerChildren: stagger } },
};
