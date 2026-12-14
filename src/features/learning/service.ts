import "server-only";

import { actionOk, type ActionResult } from "@/lib/action-result";
import { attempt } from "@/lib/run-action";

import { getWishlist } from "@/features/wishlist/api";
import { getClassroom, getMyCourses, markLecture, rememberLecture } from "./api";

/** One lecture in the player, or null when the learner can't open it. Remembers the visit. */
export async function getLectureView(userId: string, courseId: string, lectureId: string) {
  const room = await getClassroom(userId, courseId);
  const lecture = room?.sections.flatMap((s) => s.lectures).find((l) => l.id === lectureId);
  if (!room || !lecture) return null;
  await rememberLecture(userId, courseId, lectureId);
  return { ...room, lecture };
}

/** The lecture to open: the last watched one, or the first. */
export async function getResumeLectureId(userId: string, courseId: string): Promise<string | null> {
  const room = await getClassroom(userId, courseId);
  if (!room) return null;
  const all = room.sections.flatMap((s) => s.lectures);
  return (all.find((l) => l.id === room.lastLectureId) ?? all[0])?.id ?? null;
}

export async function setLectureDone(
  userId: string,
  courseId: string,
  lectureId: string,
  done: boolean,
): Promise<ActionResult<{ completedNow: boolean }>> {
  let completedNow = false;
  const result = await attempt(async () => {
    completedNow = await markLecture(userId, courseId, lectureId, done);
  });
  return result.ok ? actionOk({ completedNow }) : { ok: false, message: result.message };
}

export async function getMyLearningView(userId: string, tab: "courses" | "wishlist") {
  return {
    courses: tab === "courses" ? await getMyCourses(userId) : [],
    wishlist: tab === "wishlist" ? await getWishlist(userId) : [],
  };
}
