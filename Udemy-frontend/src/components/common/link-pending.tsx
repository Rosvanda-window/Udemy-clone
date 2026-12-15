"use client";

import { useLinkStatus } from "next/link";

import { cn } from "@/lib/utils";

/**
 * Put inside a `<Link>` (which needs `relative`): shows a thin pulsing bar while the next
 * page loads, so a click is acknowledged even when the page is not prefetched yet.
 * Always rendered, only its opacity changes, so nothing shifts.
 */
export function LinkPending({ className }: { className?: string }) {
  const { pending } = useLinkStatus();
  return (
    <span
      aria-hidden
      className={cn(
        "pointer-events-none absolute inset-x-0 bottom-0 h-1 rounded-full bg-primary",
        pending ? "animate-pulse opacity-100" : "opacity-0",
        className,
      )}
    />
  );
}
