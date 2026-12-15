import "server-only";

import type { CourseRecord } from "@/features/catalog/types";
import { assertMocks, fail } from "@/mocks/backend/common";
import * as studio from "@/mocks/backend/studio";
import { db } from "@/mocks/db";

export async function getTaughtCourses(instructorId: string): Promise<CourseRecord[]> {
  assertMocks();
  return db()
    .courses.filter((c) => c.instructorId === instructorId)
    .map(studio.settleMedia);
}

export async function getTaughtCourse(
  instructorId: string,
  courseId: string,
): Promise<CourseRecord | null> {
  assertMocks();
  const course = db().courses.find((c) => c.id === courseId && c.instructorId === instructorId);
  return course ? structuredClone(studio.settleMedia(course)) : null;
}

export async function listStudioCategories() {
  assertMocks();
  return db().categories.map(({ slug, name }) => ({ slug, name }));
}

export function checkCategory(slug: string): void {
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

export const studioApi = studio;
