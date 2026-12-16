"use server";

import { redirect } from "next/navigation";

import { routes } from "@/config/site";
import type { ActionResult } from "@/lib/action-result";
import { refresh } from "@/lib/run-action";
import { requireRole } from "@/lib/session";

import * as service from "./service";

const me = () => requireRole("INSTRUCTOR", routes.instructor);

export async function createCourseAction(formData: FormData): Promise<ActionResult> {
  const user = await me();
  const result = await service.createCourse(user.id, formData);
  if (!result.ok || !result.data)
    return { ok: false, message: result.message, fieldErrors: result.fieldErrors };
  redirect(routes.studioCourse(result.data));
}

/** How many lectures are still processing. */
export async function processingCountAction(courseId: string): Promise<number> {
  const user = await me();
  return service.countProcessing(user.id, courseId);
}

export async function saveBasicsAction(
  courseId: string,
  formData: FormData,
): Promise<ActionResult> {
  const user = await me();
  return refresh(await service.saveBasics(user.id, courseId, formData));
}

export async function savePriceAction(courseId: string, formData: FormData): Promise<ActionResult> {
  const user = await me();
  return refresh(await service.savePrice(user.id, courseId, formData));
}

export async function addSectionAction(
  courseId: string,
  formData: FormData,
): Promise<ActionResult> {
  const user = await me();
  return refresh(await service.saveSection(user.id, courseId, null, formData));
}

export async function renameSectionAction(
  courseId: string,
  sectionId: string,
  formData: FormData,
): Promise<ActionResult> {
  const user = await me();
  return refresh(await service.saveSection(user.id, courseId, sectionId, formData));
}

export async function deleteSectionAction(
  courseId: string,
  sectionId: string,
): Promise<ActionResult> {
  const user = await me();
  return refresh(await service.removeSection(user.id, courseId, sectionId));
}

export async function saveLectureAction(
  courseId: string,
  sectionId: string,
  lectureId: string | null,
  formData: FormData,
): Promise<ActionResult> {
  const user = await me();
  return refresh(await service.saveLecture(user.id, courseId, sectionId, lectureId, formData));
}

export async function deleteLectureAction(
  courseId: string,
  lectureId: string,
): Promise<ActionResult> {
  const user = await me();
  return refresh(await service.removeLecture(user.id, courseId, lectureId));
}

export async function reorderAction(
  courseId: string,
  order: Array<{ id: string; lectures: string[] }>,
): Promise<ActionResult> {
  const user = await me();
  return refresh(await service.reorderCurriculum(user.id, courseId, order));
}

export async function attachVideoAction(
  courseId: string,
  lectureId: string,
  fileId: string,
  name: string,
  seconds: number,
): Promise<ActionResult> {
  const user = await me();
  return refresh(await service.attachVideo(user.id, courseId, lectureId, fileId, name, seconds));
}

export async function startVideoUploadAction(
  lectureId: string,
  fileName: string,
  type: string,
  size: number,
): Promise<ActionResult<{ id: string; url: string; live: boolean }>> {
  const user = await me();
  return service.startVideoUpload(user, lectureId, fileName, type, size);
}

/** Live mode: called once after the file is sent, then the studio keeps polling. */
export async function syncVideoAction(lectureId: string): Promise<ActionResult> {
  await me();
  return refresh(await service.syncVideo(lectureId));
}

export async function uploadThumbnailAction(
  courseId: string,
  formData: FormData,
): Promise<ActionResult<{ live: boolean }>> {
  await me();
  return refresh(await service.uploadThumbnail(courseId, formData));
}

export async function submitForReviewAction(courseId: string): Promise<ActionResult> {
  const user = await me();
  return refresh(await service.submitForReview(user.id, courseId));
}

export async function setPublishedAction(
  courseId: string,
  published: boolean,
): Promise<ActionResult> {
  const user = await me();
  return refresh(await service.setPublished(user.id, courseId, published));
}
