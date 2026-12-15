"use client";

import { motion, type HTMLMotionProps } from "motion/react";

import { staggerContainerVariants, staggerItemVariants } from "@/lib/motion";

export type StaggerProps = HTMLMotionProps<"div">;

/** Container whose StaggerItems rise in one after another (first 12 only, 40 ms apart). */
export function Stagger(props: StaggerProps) {
  return (
    <motion.div initial="hidden" animate="visible" variants={staggerContainerVariants} {...props} />
  );
}

export interface StaggerItemProps extends HTMLMotionProps<"div"> {
  /** Position in the list; sets the delay (capped after 12 items). */
  index?: number;
}

/** Child of `Stagger`. */
export function StaggerItem({ index = 0, ...props }: StaggerItemProps) {
  return <motion.div variants={staggerItemVariants} custom={index} {...props} />;
}
