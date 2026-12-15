"use client";

import type { ReactNode } from "react";
import { motion } from "motion/react";

import { pageEnter } from "@/lib/motion";

/** Enter-only page transition: fade + 8px rise. No exit animations on route changes. */
export function PageTransition({ children }: { children: ReactNode }) {
  return (
    <motion.div
      initial={pageEnter.initial}
      animate={pageEnter.animate}
      transition={pageEnter.transition}
    >
      {children}
    </motion.div>
  );
}
