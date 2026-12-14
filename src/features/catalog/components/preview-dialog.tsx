"use client";

import type { ReactNode } from "react";
import { PlayCircle } from "lucide-react";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

/** Free preview. The video player (Mux) replaces the placeholder when video is connected. */
export function PreviewDialog({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Dialog>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent>
        <DialogTitle className="pr-8 text-lg font-bold">{title}</DialogTitle>
        <div className="flex aspect-video flex-col items-center justify-center gap-3 rounded-md bg-wine text-white">
          <PlayCircle className="size-16" strokeWidth={1.4} aria-hidden />
          <p className="text-sm text-white/80">Sample screen. No video is connected yet.</p>
        </div>
        <DialogDescription className="text-sm text-muted-foreground">
          Free preview lecture
        </DialogDescription>
      </DialogContent>
    </Dialog>
  );
}
