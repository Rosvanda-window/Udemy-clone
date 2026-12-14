"use client";

import type { ReactNode } from "react";
import { MotionConfig } from "motion/react";

import { Toaster } from "@/components/ui/sonner";

/**
 * Root client providers. No SessionProvider: the session is read on the server with `auth()`
 * and passed down as props.
 */
export function Providers({ children }: { children: ReactNode }) {
  return (
    <MotionConfig reducedMotion="user">
      {children}
      <Toaster position="top-center" closeButton />
    </MotionConfig>
  );
}
