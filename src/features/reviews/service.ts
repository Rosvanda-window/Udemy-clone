import "server-only";

import { actionError, type ActionResult } from "@/lib/action-result";
import { attempt } from "@/lib/run-action";

import { putReview } from "./api";

export async function submitReview(
  user: { id: string; name: string },
  courseId: string,
  formData: FormData,
): Promise<ActionResult> {
  const rating = Number(formData.get("rating"));
  const text = String(formData.get("text") ?? "").trim();
  const fieldErrors: Record<string, string> = {};
  if (!Number.isInteger(rating) || rating < 1 || rating > 5)
    fieldErrors.rating = "Choose 1 to 5 stars.";
  if (text.length > 1000) fieldErrors.text = "Keep it under 1000 characters.";
  if (Object.keys(fieldErrors).length > 0) {
    return actionError(fieldErrors.rating ?? fieldErrors.text!, fieldErrors);
  }
  return attempt(() => putReview(user.id, user.name, courseId, rating, text), "Review saved");
}
