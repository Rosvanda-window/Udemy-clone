"use client";

import { useRef, useState, type ChangeEvent } from "react";
import * as UpChunk from "@mux/upchunk";
import { Upload } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { createUploadAction } from "@/features/uploads/actions";
import { uploadRules } from "@/features/uploads/rules";

import { attachVideoAction } from "../actions";

/** Length of the video as the browser reads it; 60 seconds if it can't. */
function videoSeconds(file: File): Promise<number> {
  return new Promise((resolve) => {
    const video = document.createElement("video");
    const url = URL.createObjectURL(file);
    const done = (seconds: number) => {
      URL.revokeObjectURL(url);
      resolve(Number.isFinite(seconds) && seconds > 0 ? seconds : 60);
    };
    video.preload = "metadata";
    video.onloadedmetadata = () => done(video.duration);
    video.onerror = () => done(60);
    video.src = url;
  });
}

/** Uploads in chunks with UpChunk, the same way the real Mux upload will. */
export function VideoUpload({
  courseId,
  lectureId,
  replace,
}: {
  courseId: string;
  lectureId: string;
  replace: boolean;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [progress, setProgress] = useState<number | null>(null);

  const pick = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setProgress(0);
    const fail = (message?: string) => {
      setProgress(null);
      toast.error(message ?? "The upload failed. Try again.");
    };
    try {
      const ticket = await createUploadAction("video", file.type, file.size);
      if (!ticket.ok || !ticket.data) return fail(ticket.message);
      const { id, url } = ticket.data;
      const seconds = await videoSeconds(file);
      const upload = UpChunk.createUpload({ endpoint: url, file, chunkSize: 5120 });
      upload.on("progress", (e) => setProgress(Math.round(e.detail as number)));
      upload.on("error", (e) => fail((e.detail as { message?: string }).message));
      upload.on("success", async () => {
        const result = await attachVideoAction(courseId, lectureId, id, file.name, seconds);
        if (!result.ok) return fail(result.message);
        setProgress(null);
        toast.success("Video uploaded. Processing…");
      });
    } catch {
      fail();
    }
  };

  if (progress !== null) {
    return (
      <div className="flex w-40 items-center gap-2" role="status">
        <Progress value={progress} aria-label="Upload progress" />
        <span className="w-10 text-right text-xs">{progress}%</span>
      </div>
    );
  }

  return (
    <>
      <input
        ref={input}
        type="file"
        accept={uploadRules.video.types.join(",")}
        onChange={pick}
        className="sr-only"
        tabIndex={-1}
        aria-label="Video file"
      />
      <Button type="button" size="sm" variant="outline" onClick={() => input.current?.click()}>
        <Upload aria-hidden />
        {replace ? "Replace video" : "Upload video"}
      </Button>
    </>
  );
}
