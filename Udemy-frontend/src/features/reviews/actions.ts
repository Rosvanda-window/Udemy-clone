"use server";

import type { ActionResult } from "@/lib/action-result";
import { refresh } from "@/lib/run-action";
import { requireLearner } from "@/lib/session";

import { submitReview } from "./service";

export async function saveReviewAction(
  courseId: string,
  formData: FormData,
): Promise<ActionResult> {
  const user = await requireLearner();
  return refresh(await submitReview(user, courseId, formData));
}
