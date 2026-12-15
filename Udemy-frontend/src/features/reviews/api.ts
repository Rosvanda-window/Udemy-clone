import "server-only";

import { assertMocks } from "@/mocks/backend/common";
import { myReview, saveReview } from "@/mocks/backend/learning";

export async function putReview(
  userId: string,
  authorName: string,
  courseId: string,
  rating: number,
  text: string,
) {
  assertMocks();
  saveReview(userId, authorName, courseId, rating, text);
}

export async function getMyReview(userId: string, courseId: string) {
  assertMocks();
  return myReview(userId, courseId);
}
