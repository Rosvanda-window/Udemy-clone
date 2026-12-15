/**
 * Motion presets (docs/ui-spec.md → Motion). Quick and calm: 150–300 ms,
 * springs for toggles and hover lifts, nothing loops or bounces.
 * Type-only imports keep this file safe to import from Server Components.
 */
import type { Transition, Variants } from "motion/react";

/** Durations in seconds. */
export const durations = {
  fast: 0.15,
  base: 0.2,
  slow: 0.3,
} as const;

type Bezier = [number, number, number, number];

/** Cubic-bezier easings. */
export const easings: Record<"out" | "inOut" | "in", Bezier> = {
  out: [0.22, 1, 0.36, 1],
  inOut: [0.65, 0, 0.35, 1],
  in: [0.4, 0, 1, 1],
};

/** Springs: no overshoot (high damping) so nothing bounces. */
export const springs: Record<"snappy" | "lift" | "gentle", Transition> = {
  /** Toggles (wishlist heart, switches). */
  snappy: { type: "spring", stiffness: 500, damping: 35, mass: 0.8 },
  /** Hover lifts (course cards). */
  lift: { type: "spring", stiffness: 400, damping: 30 },
  /** Panels and sidebars. */
  gentle: { type: "spring", stiffness: 260, damping: 32 },
};

export const transitions: Record<"fade" | "enter" | "exit", Transition> = {
  fade: { duration: durations.base, ease: easings.out },
  enter: { duration: durations.slow, ease: easings.out },
  exit: { duration: durations.fast, ease: easings.in },
};

/** Distance (px) for rise-in animations. */
export const RISE_DISTANCE = 8;

/** Lists stagger 30–50 ms apart, first 12 items only. */
export const STAGGER_STEP = 0.04;
export const STAGGER_LIMIT = 12;

/** Delay for the item at `index`; items past the limit share the last delay. */
export function staggerDelay(index: number): number {
  return Math.min(Math.max(index, 0), STAGGER_LIMIT - 1) * STAGGER_STEP;
}

export const fadeVariants: Variants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: transitions.fade },
};

export const riseVariants: Variants = {
  hidden: { opacity: 0, y: RISE_DISTANCE },
  visible: { opacity: 1, y: 0, transition: transitions.enter },
};

/** Parent of StaggerItems: only orchestrates, children carry their own delay. */
export const staggerContainerVariants: Variants = {
  hidden: {},
  visible: {},
};

/** Child of a stagger container; pass the item index as `custom`. */
export const staggerItemVariants: Variants = {
  hidden: { opacity: 0, y: RISE_DISTANCE },
  visible: (index: number = 0) => ({
    opacity: 1,
    y: 0,
    transition: { ...transitions.enter, delay: staggerDelay(index) },
  }),
};

/** Page enter (app/template.tsx): fade + 8px rise, enter-only. */
export const pageEnter = {
  initial: { opacity: 0, y: RISE_DISTANCE },
  animate: { opacity: 1, y: 0 },
  transition: transitions.enter,
} as const;

/** Card hover lift. */
export const hoverLift = {
  whileHover: { y: -4 },
  transition: springs.lift,
} as const;
