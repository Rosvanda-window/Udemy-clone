/** course-service rules for instructors: courses, curriculum, media and review submission. */
import type { CourseRecord, Lecture } from "@/features/catalog/types";

import { db, nextId } from "../db";
import { slugify } from "../catalog";
import { courseById, fail, userById } from "./common";

const PROCESSING_MS = 6_000;

export function ownCourse(userId: string, courseId: string): CourseRecord {
  const course = courseById(courseId);
  if (course.instructorId !== userId)
    fail(403, "NOT_YOUR_COURSE", "You can only change your own courses.");
  return course;
}

/** Stands in for the Mux webhook: a processed upload becomes READY a few seconds later. */
export function settleMedia(course: CourseRecord): CourseRecord {
  for (const lecture of course.sections.flatMap((s) => s.lectures)) {
    const startedAt = processingStarted.get(lecture.id) ?? 0;
    if (lecture.status === "PROCESSING" && Date.now() - startedAt > PROCESSING_MS)
      lecture.status = "READY";
  }
  return course;
}

const processingStarted = ((
  globalThis as { reanProcessing?: Map<string, number> }
).reanProcessing ??= new Map<string, number>());

function uniqueSlug(title: string, courseId: string): string {
  const base = slugify(title) || "course";
  let slug = base;
  for (let n = 2; db().courses.some((c) => c.slug === slug && c.id !== courseId); n += 1)
    slug = `${base}-${n}`;
  return slug;
}

export function refreshTotals(course: CourseRecord): void {
  const lectures = course.sections.flatMap((s) => s.lectures);
  course.lectureCount = lectures.length;
  course.durationSeconds = lectures.reduce((sum, l) => sum + l.durationSeconds, 0);
  course.updatedAt = new Date().toISOString();
}

export type BasicsInput = Pick<
  CourseRecord,
  | "title"
  | "subtitle"
  | "categorySlug"
  | "level"
  | "language"
  | "whatYouWillLearn"
  | "requirements"
  | "description"
>;

export function createCourse(userId: string, title: string, categorySlug: string): CourseRecord {
  const now = new Date().toISOString();
  const id = nextId("course");
  const course: CourseRecord = {
    id,
    slug: uniqueSlug(title, id),
    title,
    categorySlug,
    subtitle: "",
    instructorId: userId,
    instructorName: userById(userId).name,
    price: 0,
    rating: 0,
    reviewCount: 0,
    studentCount: 0,
    durationSeconds: 0,
    lectureCount: 0,
    level: "BEGINNER",
    language: "English",
    thumbnailUrl: null,
    bestseller: false,
    createdAt: now,
    updatedAt: now,
    status: "DRAFT",
    whatYouWillLearn: [],
    requirements: [],
    description: [],
    sections: [],
    ratingBreakdown: [0, 0, 0, 0, 0],
  };
  db().courses.push(course);
  return course;
}

export function saveBasics(userId: string, courseId: string, input: BasicsInput): void {
  const course = ownCourse(userId, courseId);
  // A published course keeps its address so links to it keep working.
  if (course.status === "DRAFT") course.slug = uniqueSlug(input.title, course.id);
  Object.assign(course, input, { updatedAt: new Date().toISOString() });
}

export function setThumbnail(userId: string, courseId: string, url: string | null): void {
  ownCourse(userId, courseId).thumbnailUrl = url;
}

export function savePrice(userId: string, courseId: string, price: number): void {
  const course = ownCourse(userId, courseId);
  course.price = price;
  course.updatedAt = new Date().toISOString();
}

function section(course: CourseRecord, sectionId: string) {
  return (
    course.sections.find((s) => s.id === sectionId) ??
    fail(404, "SECTION_NOT_FOUND", "That section doesn't exist.")
  );
}

function lectureOf(course: CourseRecord, lectureId: string): Lecture {
  return (
    course.sections.flatMap((s) => s.lectures).find((l) => l.id === lectureId) ??
    fail(404, "LECTURE_NOT_FOUND", "That lecture doesn't exist.")
  );
}

export function addSection(userId: string, courseId: string, title: string): void {
  ownCourse(userId, courseId).sections.push({ id: nextId("section"), title, lectures: [] });
}

export function renameSection(
  userId: string,
  courseId: string,
  sectionId: string,
  title: string,
): void {
  section(ownCourse(userId, courseId), sectionId).title = title;
}

export function deleteSection(userId: string, courseId: string, sectionId: string): void {
  const course = ownCourse(userId, courseId);
  course.sections = course.sections.filter((s) => s.id !== sectionId);
  refreshTotals(course);
}

export function saveLecture(
  userId: string,
  courseId: string,
  input: {
    sectionId: string;
    lectureId?: string;
    title: string;
    type: Lecture["type"];
    article: string;
    freePreview: boolean;
  },
): void {
  const course = ownCourse(userId, courseId);
  const isArticle = input.type === "ARTICLE";
  const fields = {
    title: input.title,
    type: input.type,
    freePreview: input.freePreview,
    article: isArticle ? input.article : undefined,
  };
  if (input.lectureId) {
    const lecture = lectureOf(course, input.lectureId);
    const changedType = lecture.type !== input.type;
    Object.assign(lecture, fields);
    if (isArticle)
      Object.assign(lecture, { status: "READY", durationSeconds: readingSeconds(input.article) });
    else if (changedType) Object.assign(lecture, { status: "UPLOADING", durationSeconds: 0 });
  } else {
    section(course, input.sectionId).lectures.push({
      id: nextId("lecture"),
      ...fields,
      status: isArticle ? "READY" : "UPLOADING",
      durationSeconds: isArticle ? readingSeconds(input.article) : 0,
    });
  }
  refreshTotals(course);
}

function readingSeconds(text: string): number {
  return Math.max(60, Math.round((text.split(/\s+/).length / 200) * 60));
}

export function attachVideo(
  userId: string,
  courseId: string,
  lectureId: string,
  fileName: string,
  seconds: number,
  url: string,
): void {
  const course = ownCourse(userId, courseId);
  const lecture = lectureOf(course, lectureId);
  Object.assign(lecture, {
    status: "PROCESSING",
    videoName: fileName,
    videoUrl: url,
    durationSeconds: Math.max(1, Math.round(seconds)),
  });
  processingStarted.set(lecture.id, Date.now());
  refreshTotals(course);
}

export function deleteLecture(userId: string, courseId: string, lectureId: string): void {
  const course = ownCourse(userId, courseId);
  for (const s of course.sections) s.lectures = s.lectures.filter((l) => l.id !== lectureId);
  refreshTotals(course);
}

/** `order` lists every section with its lecture ids, as dragged. */
export function reorder(
  userId: string,
  courseId: string,
  order: Array<{ id: string; lectures: string[] }>,
): void {
  const course = ownCourse(userId, courseId);
  const sections = new Map(course.sections.map((s) => [s.id, s]));
  const lectures = new Map(course.sections.flatMap((s) => s.lectures).map((l) => [l.id, l]));
  const ids = order.flatMap((s) => s.lectures);
  const complete =
    order.length === sections.size &&
    new Set(order.map((s) => s.id)).size === sections.size &&
    order.every((s) => sections.has(s.id)) &&
    ids.length === lectures.size &&
    new Set(ids).size === lectures.size &&
    ids.every((id) => lectures.has(id));
  if (!complete)
    fail(409, "OUTDATED_ORDER", "The curriculum changed. Reload the page and try again.");
  course.sections = order.map((s) => ({
    ...sections.get(s.id)!,
    lectures: s.lectures.map((id) => lectures.get(id)!),
  }));
}

export function missingForReview(course: CourseRecord): string[] {
  const missing: string[] = [];
  if (!course.subtitle) missing.push("Add a subtitle (Basics)");
  if (course.description.length === 0) missing.push("Add a description (Basics)");
  if (course.whatYouWillLearn.length === 0) missing.push("Say what learners will learn (Basics)");
  if (!course.thumbnailUrl) missing.push("Add a thumbnail (Basics)");
  if (!course.sections.some((s) => s.lectures.some((l) => (l.status ?? "READY") === "READY"))) {
    missing.push("Add at least one lecture that is ready (Curriculum)");
  }
  return missing;
}

export function submitForReview(userId: string, courseId: string): void {
  const course = settleMedia(ownCourse(userId, courseId));
  if (course.status !== "DRAFT" && course.status !== "REJECTED")
    fail(409, "WRONG_STATUS", "This course can't be submitted now.");
  const missing = missingForReview(course);
  if (missing.length > 0) fail(400, "COURSE_INCOMPLETE", missing[0]!);
  course.status = "IN_REVIEW";
  course.rejectionReason = undefined;
}

export function setPublished(userId: string, courseId: string, published: boolean): void {
  const course = ownCourse(userId, courseId);
  if (course.status !== (published ? "UNPUBLISHED" : "PUBLISHED"))
    fail(409, "WRONG_STATUS", "The course status has changed. Reload the page.");
  course.status = published ? "PUBLISHED" : "UNPUBLISHED";
}
