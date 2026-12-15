import "server-only";

import {
  type ApiCourseDetail,
  type ApiReview,
  toRecord,
  toReview,
} from "@/features/catalog/live";
import type { CourseRecord, Review } from "@/features/catalog/types";
import { api } from "@/lib/api-client";
import { type BackendPage, orNull, readAllPages } from "@/lib/api-page";

/** learning-service `MyCourseResponse`. */
interface ApiMyCourse {
  courseId: string;
  slug: string;
  title: string;
  instructorName: string;
  percent: number;
  completed: boolean;
  lastLectureId: string | null;
  enrolledAt: string;
  completedAt: string | null;
}

/** learning-service `ClassroomResponse`. */
interface ApiClassroom {
  courseId: string;
  completedLectureIds: string[];
  lastLectureId: string | null;
  percent: number;
  finished: boolean;
  certificateAvailable: boolean;
}

async function myCourses(): Promise<ApiMyCourse[]> {
  return readAllPages<ApiMyCourse>((page, size) =>
    api.get<BackendPage<ApiMyCourse>>("/api/v1/enrollments/me", { query: { page, size } }),
  );
}

/** The classroom route knows the course id; the catalog is read by slug. */
async function slugOf(courseId: string): Promise<string | null> {
  const mine = await myCourses();
  return mine.find((course) => course.courseId === courseId)?.slug ?? null;
}

async function courseBySlug(slug: string): Promise<CourseRecord | null> {
  const course = await orNull(
    api.get<ApiCourseDetail>(`/api/v1/catalog/courses/${encodeURIComponent(slug)}`, {
      authenticated: false,
    }),
  );
  return course ? toRecord(course) : null;
}

async function reviewsOf(courseId: string): Promise<Review[]> {
  try {
    const page = await api.get<BackendPage<ApiReview>>(`/api/v1/courses/${courseId}/reviews`, {
      authenticated: false,
      query: { size: 6 },
    });
    return page.items.map(toReview);
  } catch {
    return [];
  }
}

export async function getMyReview(courseId: string) {
  // 204 No Content when this learner has not written one.
  const review = await orNull(
    api.get<ApiReview | undefined>(`/api/v1/courses/${courseId}/reviews/me`),
  );
  return review ? toReview(review) : null;
}

export async function getClassroom(courseId: string) {
  const enrollment = await orNull(api.get<ApiClassroom>(`/api/v1/enrollments/${courseId}`));
  if (!enrollment) return null;
  const slug = await slugOf(courseId);
  const course = slug ? await courseBySlug(slug) : null;
  if (!course) return null;
  return {
    course,
    sections: course.sections
      .map((s) => ({ ...s, lectures: s.lectures.filter((l) => (l.status ?? "READY") === "READY") }))
      .filter((s) => s.lectures.length > 0),
    completed: enrollment.completedLectureIds ?? [],
    lastLectureId: enrollment.lastLectureId ?? undefined,
    finished: enrollment.finished,
    percent: enrollment.percent,
    review: await getMyReview(courseId),
    reviews: await reviewsOf(courseId),
  };
}

/** Returns true when this tick finished the whole course. */
export async function markLecture(courseId: string, lectureId: string, done: boolean) {
  const result = await api.put<ApiClassroom>(
    `/api/v1/progress/${courseId}/lectures/${lectureId}`,
    { done },
  );
  return result.finished && result.percent === 100;
}

export async function rememberLecture(courseId: string, lectureId: string) {
  await api.put(`/api/v1/enrollments/${courseId}/last-lecture/${lectureId}`);
}

export async function hasEnrolled(courseId: string): Promise<boolean> {
  const enrollment = await orNull(api.get<ApiClassroom>(`/api/v1/enrollments/${courseId}`));
  return enrollment !== null;
}

export async function getMyCourses() {
  const mine = await myCourses();
  const courses = await Promise.all(
    mine.map((row) =>
      courseBySlug(row.slug).then((course) => ({ row, course })),
    ),
  );
  return courses.flatMap(({ row, course }) =>
    course ? [{ course, percent: row.percent, completed: row.completed }] : [],
  );
}

/** Null until the learner has finished the course. */
export async function getCompletion(courseId: string) {
  const mine = await myCourses();
  const row = mine.find((course) => course.courseId === courseId);
  if (!row?.completed) return null;
  return {
    courseTitle: row.title,
    courseSlug: row.slug,
    instructor: row.instructorName,
    completedAt: row.completedAt ?? row.enrolledAt,
  };
}

export async function putReview(courseId: string, rating: number, text: string) {
  await api.put(`/api/v1/courses/${courseId}/reviews/me`, { rating, text });
}
