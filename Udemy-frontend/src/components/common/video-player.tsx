"use client";

import dynamic from "next/dynamic";

import { Bone } from "@/components/common/skeletons";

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

/** Mux Player. Mock mode plays a local file; real lectures will pass a signed playback id. */
export function VideoPlayer({
  src,
  title,
  onEnded,
  resumeKey,
}: {
  src?: string;
  title: string;
  onEnded?: () => void;
  /** Remembers where the learner stopped, under this key, in this browser. */
  resumeKey?: string;
}) {
  const storageKey = resumeKey ? `resume:${resumeKey}` : null;
  const startTime = storageKey ? readResume(storageKey) : undefined;
  return (
    <MuxPlayer
      src={src ?? sampleVideo}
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
