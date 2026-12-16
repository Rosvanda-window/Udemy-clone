import "server-only";

import { env } from "@/config/env";
import { api } from "@/lib/api-client";

export interface Playback {
  playbackId: string;
  /** Signed Mux token. The backend makes it, and it works for a short time. */
  token: string;
}

/**
 * Live mode: asks course-service if this person may watch the lecture and gets a signed Mux token.
 * Mock mode: null, because the player uses a local sample file there.
 */
export async function getPlayback(lectureId: string): Promise<Playback | null> {
  if (env.useMocks) return null;
  const response = await api.get<Playback>(`/api/v1/lectures/${lectureId}/playback`);
  return { playbackId: response.playbackId, token: response.token };
}
