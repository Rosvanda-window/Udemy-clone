import "server-only";

import { getCoursesByIds } from "@/features/catalog/api";
import { assertMocks, courseById, isEnrolled } from "@/mocks/backend/common";
import {
  enrollmentOf,
  myReview,
  progressPercent,
  setLectureDone,
  visitLecture,
} from "@/mocks/backend/learning";
import { settleMedia } from "@/mocks/backend/studio";
import { db } from "@/mocks/db";

/** What the player needs, for enrolled learners only. */
export async function getClassroom(userId: string, courseId: string) {
  assertMocks();
  const exists = db().courses.some((c) => c.id === courseId);
  if (!exists || !isEnrolled(userId, courseId)) return null;
  const course = settleMedia(courseById(courseId));
  const enrollment = enrollmentOf(userId, courseId);
  return {
    course,
    sections: course.sections
      .map((s) => ({ ...s, lectures: s.lectures.filter((l) => (l.status ?? "READY") === "READY") }))
      .filter((s) => s.lectures.length > 0),
    completed: [...enrollment.completed],
    lastLectureId: enrollment.lastLectureId,
    finished: Boolean(enrollment.completedAt),
    percent: progressPercent(userId, courseId),
    review: myReview(userId, courseId),
    reviews: db()
      .reviews.filter((r) => r.courseId === courseId)
      .slice(0, 6),
  };
}

export async function markLecture(
  userId: string,
  courseId: string,
  lectureId: string,
  done: boolean,
) {
  assertMocks();
  return setLectureDone(userId, courseId, lectureId, done);
}

export async function rememberLecture(userId: string, courseId: string, lectureId: string) {
  assertMocks();
  visitLecture(userId, courseId, lectureId);
}

export async function hasEnrolled(userId: string, courseId: string) {
  assertMocks();
  return isEnrolled(userId, courseId);
}

export async function getMyCourses(userId: string) {
  assertMocks();
  const enrollments = db().enrollments.filter((e) => e.userId === userId);
  const courses = await getCoursesByIds(enrollments.map((e) => e.courseId));
  return courses.map((course) => ({
    course,
    percent: progressPercent(userId, course.id),
    completed: Boolean(enrollments.find((e) => e.courseId === course.id)?.completedAt),
  }));
}

/** Null until the learner has finished the course. */
export async function getCompletion(userId: string, courseId: string) {
  assertMocks();
  const enrollment = db().enrollments.find((e) => e.userId === userId && e.courseId === courseId);
  if (!enrollment?.completedAt) return null;
  const course = courseById(courseId);
  return {
    courseTitle: course.title,
    courseSlug: course.slug,
    instructor: course.instructorName,
    completedAt: enrollment.completedAt,
  };
}
