"use client";

import MuxPlayer from "@mux/mux-player-react";

export const sampleVideo = "/mock/sample-lecture.mp4";

/** Mux Player. Mock mode plays a local file; real lectures will pass a signed playback id. */
export function VideoPlayer({
  src,
  title,
  onEnded,
}: {
  src?: string;
  title: string;
  onEnded?: () => void;
}) {
  return (
    <MuxPlayer
      src={src ?? sampleVideo}
      streamType="on-demand"
      title={title}
      accentColor="#6d28d2"
      disableTracking
      disableCookies
      onEnded={onEnded}
      style={{ width: "100%", aspectRatio: "16 / 9" }}
    />
  );
}
