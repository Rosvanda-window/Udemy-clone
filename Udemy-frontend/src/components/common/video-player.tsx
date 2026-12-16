"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";

import { Bone } from "@/components/common/skeletons";
import { playbackAction } from "@/features/playback/actions";

// The Mux player is large and needs the browser: load it only when a video is shown.
const MuxPlayer = dynamic(() => import("@mux/mux-player-react"), {
  ssr: false,
  loading: () => <Bone className="aspect-video w-full rounded-none bg-muted-foreground/20" />,
});

export const sampleVideo = "/mock/sample-lecture.mp4";

function readResume(key: string): number | undefined {
  try {
    const value = Number(window.localStorage.getItem(key));
    return value > 0 ? value : undefined;
  } catch {
    return undefined;
  }
}

function writeResume(key: string, seconds: number) {
  try {
    window.localStorage.setItem(key, String(Math.floor(seconds)));
  } catch {
    // Storage full or blocked: resuming is a nicety, so ignore.
  }
}

function clearResume(key: string) {
  try {
    window.localStorage.removeItem(key);
  } catch {
    // See writeResume.
  }
}

type Source =
  | { kind: "loading" }
  | { kind: "file" }
  | { kind: "mux"; playbackId: string; token: string }
  | { kind: "error"; message: string };

/**
 * Mux Player. With a `lectureId` it asks the backend for a signed Mux token (live mode).
 * In mock mode that answer is empty, so it plays `src` or the local sample file.
 */
export function VideoPlayer({
  lectureId,
  src,
  title,
  onEnded,
  resumeKey,
}: {
  lectureId?: string;
  src?: string;
  title: string;
  onEnded?: () => void;
  /** Remembers where the learner stopped, under this key, in this browser. */
  resumeKey?: string;
}) {
  const storageKey = resumeKey ? `resume:${resumeKey}` : null;
  const startTime = storageKey ? readResume(storageKey) : undefined;

  const [source, setSource] = useState<Source>(lectureId ? { kind: "loading" } : { kind: "file" });
  useEffect(() => {
    if (!lectureId) return;
    let cancelled = false;
    playbackAction(lectureId).then((result) => {
      if (cancelled) return;
      if (!result.ok) {
        setSource({ kind: "error", message: result.message ?? "This video cannot be played." });
      } else if (result.data) {
        setSource({ kind: "mux", playbackId: result.data.playbackId, token: result.data.token });
      } else {
        setSource({ kind: "file" });
      }
    });
    return () => {
      cancelled = true;
    };
  }, [lectureId]);

  if (source.kind === "loading") {
    return <Bone className="aspect-video w-full rounded-none bg-muted-foreground/20" />;
  }
  if (source.kind === "error") {
    return (
      <div className="flex aspect-video w-full items-center justify-center bg-black p-6 text-center text-sm text-white">
        {source.message}
      </div>
    );
  }
  return (
    <MuxPlayer
      {...(source.kind === "mux"
        ? { playbackId: source.playbackId, tokens: { playback: source.token } }
        : { src: src ?? sampleVideo })}
      streamType="on-demand"
      title={title}
      accentColor="#6d28d2"
      disableTracking
      disableCookies
      startTime={startTime}
      onTimeUpdate={(event) => {
        if (!storageKey) return;
        const player = event.currentTarget as HTMLMediaElement;
        // Saving every few seconds is enough; skip the first seconds and the very end.
        if (Math.floor(player.currentTime) % 5 === 0 && player.currentTime > 5) {
          writeResume(storageKey, player.currentTime);
        }
      }}
      onEnded={() => {
        if (storageKey) clearResume(storageKey);
        onEnded?.();
      }}
      style={{ width: "100%", aspectRatio: "16 / 9" }}
    />
  );
}
