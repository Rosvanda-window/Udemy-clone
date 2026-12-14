import { notFound, redirect } from "next/navigation";

import { routes } from "@/config/site";
import { getResumeLectureId } from "@/features/learning/service";
import { requireUser } from "@/lib/session";

/** Opens the last watched lecture, or the first one. */
export default async function LearnPage({ params }: { params: Promise<{ courseId: string }> }) {
  const { courseId } = await params;
  const user = await requireUser(routes.learn(courseId));
  const lectureId = await getResumeLectureId(user.id, courseId);
  if (!lectureId) notFound();
  redirect(routes.lecture(courseId, lectureId));
}
