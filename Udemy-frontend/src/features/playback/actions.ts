"use server";

import { actionFromError, actionOk, type ActionResult } from "@/lib/action-result";

import { getPlayback, type Playback } from "./api";

/** The player calls this when it opens a lecture. The answer is null in mock mode. */
export async function playbackAction(lectureId: string): Promise<ActionResult<Playback | null>> {
  try {
    return actionOk(await getPlayback(lectureId));
  } catch (error) {
    return actionFromError(error);
  }
}
