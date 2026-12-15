/** learning-service rules: progress, certificates and reviews. */
import { db, nextId } from "../db";
import { courseById, fail, isEnrolled, notify } from "./common";

export function enrollmentOf(userId: string, courseId: string) {
  return (
    db().enrollments.find((e) => e.userId === userId && e.courseId === courseId) ??
    fail(403, "NOT_ENROLLED", "You're not enrolled in this course.")
  );
}

export function lectureIds(courseId: string): string[] {
  return courseById(courseId).sections.flatMap((s) => s.lectures.map((l) => l.id));
}

export function progressPercent(userId: string, courseId: string): number {
  const ids = lectureIds(courseId);
  const done = enrollmentOf(userId, courseId).completed.filter((id) => ids.includes(id)).length;
  return ids.length === 0 ? 0 : Math.floor((done / ids.length) * 100);
}

export function visitLecture(userId: string, courseId: string, lectureId: string): void {
  if (lectureIds(courseId).includes(lectureId))
    enrollmentOf(userId, courseId).lastLectureId = lectureId;
}

/** Returns true when this change finished the course for the first time. */
export function setLectureDone(
  userId: string,
  courseId: string,
  lectureId: string,
  done: boolean,
): boolean {
  if (!lectureIds(courseId).includes(lectureId))
    fail(404, "LECTURE_NOT_FOUND", "That lecture doesn't exist.");
  const enrollment = enrollmentOf(userId, courseId);
  enrollment.completed = enrollment.completed.filter((id) => id !== lectureId);
  if (done) enrollment.completed.push(lectureId);
  if (enrollment.completedAt || progressPercent(userId, courseId) < 100) return false;
  enrollment.completedAt = new Date().toISOString();
  notify(
    userId,
    "Certificate ready",
    `You completed ${courseById(courseId).title}.`,
    `/learn/${courseId}`,
  );
  return true;
}

export function myReview(userId: string, courseId: string) {
  return db().reviews.find((r) => r.userId === userId && r.courseId === courseId) ?? null;
}

export function saveReview(
  userId: string,
  authorName: string,
  courseId: string,
  rating: number,
  text: string,
): void {
  if (!isEnrolled(userId, courseId))
    fail(403, "NOT_ENROLLED", "Only enrolled learners can review.");
  const course = courseById(courseId);
  const existing = myReview(userId, courseId);
  const total = course.rating * course.reviewCount;
  if (existing) {
    course.rating = (total - existing.rating + rating) / Math.max(1, course.reviewCount);
    Object.assign(existing, { rating, text, createdAt: new Date().toISOString() });
  } else {
    course.reviewCount += 1;
    course.rating = (total + rating) / course.reviewCount;
    db().reviews.unshift({
      id: nextId("review"),
      courseId,
      userId,
      authorName,
      rating,
      text,
      createdAt: new Date().toISOString(),
    });
  }
}
