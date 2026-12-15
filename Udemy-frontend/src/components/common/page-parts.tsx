import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";

import { cn } from "@/lib/utils";

export function PageHeader({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="mb-6 flex items-center justify-between gap-4">
      <h1 className="text-3xl font-bold">{title}</h1>
      {children}
    </div>
  );
}

export function EmptyState({
  icon: Icon,
  title,
  text,
  children,
}: {
  icon: LucideIcon;
  title: string;
  text: string;
  children?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-lg border border-dashed px-6 py-16 text-center">
      <Icon className="size-10 text-muted-foreground" aria-hidden />
      <h2 className="text-xl font-bold">{title}</h2>
      <p className="max-w-md text-sm text-muted-foreground">{text}</p>
      {children}
    </div>
  );
}

const tones: Record<string, string> = {
  PAID: "bg-emerald-100 text-emerald-900",
  APPROVED: "bg-emerald-100 text-emerald-900",
  PUBLISHED: "bg-emerald-100 text-emerald-900",
  PENDING: "bg-highlight text-foreground",
  PENDING_PAYMENT: "bg-highlight text-foreground",
  IN_REVIEW: "bg-highlight text-foreground",
  REJECTED: "bg-accent text-destructive",
  CANCELLED: "bg-muted text-muted-foreground",
  DRAFT: "bg-muted text-foreground",
  UNPUBLISHED: "bg-muted text-muted-foreground",
};

export function StatusBadge({ status }: { status: string }) {
  const label = status.charAt(0) + status.slice(1).toLowerCase().replaceAll("_", " ");
  return (
    <span
      className={cn(
        "inline-block rounded-sm px-2 py-0.5 text-xs font-bold",
        tones[status] ?? "bg-muted",
      )}
    >
      {label}
    </span>
  );
}
