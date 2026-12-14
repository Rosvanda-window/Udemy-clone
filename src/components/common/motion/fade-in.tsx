"use client";

import { motion, type HTMLMotionProps } from "motion/react";

import { RISE_DISTANCE, transitions } from "@/lib/motion";

export interface FadeInProps extends HTMLMotionProps<"div"> {
  /** Also rise 8px while fading in (default true). */
  rise?: boolean;
  /** Delay in seconds. */
  delay?: number;
}

/** Fade (and rise) in once on mount. */
export function FadeIn({ rise = true, delay = 0, ...props }: FadeInProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: rise ? RISE_DISTANCE : 0 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ ...transitions.enter, delay }}
      {...props}
    />
  );
}
