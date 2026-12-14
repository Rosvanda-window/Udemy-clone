"use server";

import type { ActionResult } from "@/lib/action-result";
import { refresh } from "@/lib/run-action";
import { requireLearner } from "@/lib/session";

import { setLectureDone } from "./service";

export async function setLectureDoneAction(
  courseId: string,
  lectureId: string,
  done: boolean,
): Promise<ActionResult<{ completedNow: boolean }>> {
  const user = await requireLearner();
  return refresh(await setLectureDone(user.id, courseId, lectureId, done));
}
