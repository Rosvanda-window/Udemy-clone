import "server-only";

import type { CourseRecord, Lecture } from "@/features/catalog/types";
import { env } from "@/config/env";
import { assertMocks, fail } from "@/mocks/backend/common";
import * as studio from "@/mocks/backend/studio";
import { db } from "@/mocks/db";

import * as live from "./live";

export async function getTaughtCourses(instructorId: string): Promise<CourseRecord[]> {
  if (!env.useMocks) return live.getTaughtCourses();
  assertMocks();
  return db()
    .courses.filter((c) => c.instructorId === instructorId)
    .map(studio.settleMedia);
}

export async function getTaughtCourse(
  instructorId: string,
  courseId: string,
): Promise<CourseRecord | null> {
  if (!env.useMocks) return live.getTaughtCourse(courseId);
  assertMocks();
  const course = db().courses.find((c) => c.id === courseId && c.instructorId === instructorId);
  return course ? structuredClone(studio.settleMedia(course)) : null;
}

export async function listStudioCategories() {
  if (!env.useMocks) return live.listStudioCategories();
  assertMocks();
  return db().categories.map(({ slug, name }) => ({ slug, name }));
}

/** Mock mode checks here; live mode lets course-service answer. */
export function checkCategory(slug: string): void {
  if (!env.useMocks) return;
  if (!db().categories.some((c) => c.slug === slug))
    fail(400, "BAD_CATEGORY", "Choose a category.");
}

/** The uploaded file must exist, belong to the caller and be complete. */
export function uploadedFile(ownerId: string, fileId: string, kind: "video" | "image") {
  const file = db().files.get(fileId);
  if (!file?.bytes || file.ownerId !== ownerId || !file.type.startsWith(`${kind}/`)) {
    fail(400, "UPLOAD_MISSING", "The upload didn't finish. Try again.");
  }
  return file;
}

/** Every write the studio makes. Mock mode keeps using src/mocks/. */
export const studioApi = {
  missingForReview: studio.missingForReview,

  createCourse: async (instructorId: string, title: string, categorySlug: string) =>
    env.useMocks
      ? studio.createCourse(instructorId, title, categorySlug).id
      : live.createCourse(title, categorySlug),

  saveBasics: async (instructorId: string, courseId: string, input: studio.BasicsInput) =>
    env.useMocks
      ? studio.saveBasics(instructorId, courseId, input)
      : live.saveBasics(courseId, input),

  setThumbnail: async (instructorId: string, courseId: string, url: string | null) => {
    // Live pictures need S3; the course keeps the thumbnail it already has.
    if (env.useMocks) studio.setThumbnail(instructorId, courseId, url);
  },

  savePrice: async (instructorId: string, courseId: string, price: number) =>
    env.useMocks
      ? studio.savePrice(instructorId, courseId, price)
      : live.savePrice(courseId, price),

  addSection: async (instructorId: string, courseId: string, title: string) =>
    env.useMocks
      ? studio.addSection(instructorId, courseId, title)
      : live.addSection(courseId, title),

  renameSection: async (
    instructorId: string,
    courseId: string,
    sectionId: string,
    title: string,
  ) =>
    env.useMocks
      ? studio.renameSection(instructorId, courseId, sectionId, title)
      : live.renameSection(sectionId, title),

  deleteSection: async (instructorId: string, courseId: string, sectionId: string) =>
    env.useMocks
      ? studio.deleteSection(instructorId, courseId, sectionId)
      : live.deleteSection(sectionId),

  saveLecture: async (
    instructorId: string,
    courseId: string,
    input: {
      sectionId: string;
      lectureId?: string;
      title: string;
      type: Lecture["type"];
      article: string;
      freePreview: boolean;
    },
  ) => (env.useMocks ? studio.saveLecture(instructorId, courseId, input) : live.saveLecture(input)),

  deleteLecture: async (instructorId: string, courseId: string, lectureId: string) =>
    env.useMocks
      ? studio.deleteLecture(instructorId, courseId, lectureId)
      : live.deleteLecture(lectureId),

  reorder: async (
    instructorId: string,
    courseId: string,
    order: Array<{ id: string; lectures: string[] }>,
  ) =>
    env.useMocks ? studio.reorder(instructorId, courseId, order) : live.reorder(courseId, order),

  submitForReview: async (instructorId: string, courseId: string) =>
    env.useMocks ? studio.submitForReview(instructorId, courseId) : live.submitForReview(courseId),

  setPublished: async (instructorId: string, courseId: string, published: boolean) =>
    env.useMocks
      ? studio.setPublished(instructorId, courseId, published)
      : live.setPublished(courseId, published),

  /** Live mode only. Mock mode keeps pictures through the old ticket flow. */
  uploadThumbnail: async (courseId: string, file: File) => live.uploadThumbnail(courseId, file),

  /** Live mode only: ask Mux (through the backend) where a video stands. Mock mode has nothing to ask. */
  syncVideo: async (lectureId: string) => (env.useMocks ? null : live.syncVideo(lectureId)),

  createVideoUpload: async (lectureId: string, fileName: string) =>
    live.createVideoUpload(lectureId, fileName),

  attachVideo: async (
    instructorId: string,
    courseId: string,
    lectureId: string,
    fileName: string,
    seconds: number,
    url: string,
  ) =>
    env.useMocks
      ? studio.attachVideo(instructorId, courseId, lectureId, fileName, seconds, url)
      : live.attachVideo(),
};
