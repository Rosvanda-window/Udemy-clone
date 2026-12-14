"use client";

import { motion, type HTMLMotionProps } from "motion/react";

import { hoverLift } from "@/lib/motion";

/** Lifts its content a few pixels on hover/focus (course cards). Spring, no bounce. */
export function HoverLift(props: HTMLMotionProps<"div">) {
  return (
    <motion.div
      whileHover={hoverLift.whileHover}
      whileFocus={hoverLift.whileHover}
      transition={hoverLift.transition}
      {...props}
    />
  );
}
