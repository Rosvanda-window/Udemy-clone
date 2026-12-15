import "server-only";

import * as live from "@/features/learning/live";
import { env } from "@/config/env";
import { assertMocks } from "@/mocks/backend/common";
import { myReview, saveReview } from "@/mocks/backend/learning";

export async function putReview(
  userId: string,
  authorName: string,
  courseId: string,
  rating: number,
  text: string,
) {
  if (!env.useMocks) return live.putReview(courseId, rating, text);
  assertMocks();
  saveReview(userId, authorName, courseId, rating, text);
}

export async function getMyReview(userId: string, courseId: string) {
  if (!env.useMocks) return live.getMyReview(courseId);
  assertMocks();
  return myReview(userId, courseId);
}
