"use client";

import type { ReactNode } from "react";

import { VideoPlayer } from "@/components/common/video-player";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

import type { Lecture } from "../types";

/** Free preview: the video, or the text of an article lecture. */
export function PreviewDialog({
  title,
  lecture,
  children,
}: {
  title: string;
  lecture?: Lecture;
  children: ReactNode;
}) {
  return (
    <Dialog>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent>
        <DialogTitle className="pr-8 text-lg font-bold">{title}</DialogTitle>
        {lecture?.type === "ARTICLE" ? (
          <p className="max-h-80 overflow-y-auto text-sm leading-relaxed whitespace-pre-line">
            {lecture.article ?? "This sample article has no text yet."}
          </p>
        ) : (
          <div className="overflow-hidden rounded-md bg-wine">
            <VideoPlayer lectureId={lecture?.id} src={lecture?.videoUrl} title={title} />
          </div>
        )}
        <DialogDescription className="text-sm text-muted-foreground">
          Free preview lecture
        </DialogDescription>
      </DialogContent>
    </Dialog>
  );
}
