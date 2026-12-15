import { cn } from "@/lib/utils";

/** Grey placeholder block for `loading.tsx` files. */
export function Bone({ className }: { className?: string }) {
  return <div className={cn("animate-pulse rounded bg-muted", className)} />;
}

/** Wrapper that tells screen readers the page is loading. */
export function LoadingShell({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div role="status" aria-live="polite" aria-busy className={className}>
      <span className="sr-only">Loading…</span>
      {children}
    </div>
  );
}
