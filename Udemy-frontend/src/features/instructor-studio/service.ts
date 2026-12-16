import "server-only";

import type { CourseLevel, Lecture } from "@/features/catalog/types";
import { env } from "@/config/env";
import { requestUpload } from "@/features/uploads/service";
import { mockFileUrl, uploadRules } from "@/features/uploads/rules";
import { actionError, actionFromError, actionOk, type ActionResult } from "@/lib/action-result";
import type { Role } from "@/lib/roles";
import { attempt } from "@/lib/run-action";
import { getBoolean, getString, patterns, validateForm } from "@/lib/validation";

import {
  checkCategory,
  getTaughtCourse,
  listStudioCategories,
  studioApi,
  uploadedFile,
} from "./api";

const levels: CourseLevel[] = ["BEGINNER", "INTERMEDIATE", "ADVANCED", "ALL_LEVELS"];
const lines = (value: string) =>
  value
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);

export async function getEditorView(instructorId: string, courseId: string) {
  const course = await getTaughtCourse(instructorId, courseId);
  if (!course) return null;
  return {
    course,
    categories: await listStudioCategories(),
    missing: studioApi.missingForReview(course),
  };
}

/** `data` is the new course id. */
export async function createCourse(
  instructorId: string,
  formData: FormData,
): Promise<ActionResult<string>> {
  const { values, fieldErrors, valid } = validateForm(formData, {
    title: { label: "Title", required: true, minLength: 5, maxLength: 100 },
    categorySlug: { label: "Category", required: true },
  });
  if (!valid) return actionError("Check the highlighted fields.", fieldErrors);
  let id = "";
  const result = await attempt(async () => {
    checkCategory(values.categorySlug);
    id = await studioApi.createCourse(instructorId, values.title, values.categorySlug);
  });
  return { ...result, data: id };
}

export async function saveBasics(
  instructorId: string,
  courseId: string,
  formData: FormData,
): Promise<ActionResult> {
  const { values, fieldErrors, valid } = validateForm(formData, {
    title: { label: "Title", required: true, minLength: 5, maxLength: 100 },
    subtitle: { label: "Subtitle", maxLength: 160 },
    categorySlug: { label: "Category", required: true },
    level: { label: "Level", required: true },
    language: { label: "Language", required: true },
    description: { label: "Description", maxLength: 5000 },
    whatYouWillLearn: { label: "This list", maxLength: 2000 },
    requirements: { label: "This list", maxLength: 2000 },
  });
  if (!valid) return actionError("Check the highlighted fields.", fieldErrors);
  const thumbnail = getString(formData, "thumbnailUrl");
  return attempt(async () => {
    checkCategory(values.categorySlug);
    await studioApi.saveBasics(instructorId, courseId, {
      title: values.title,
      subtitle: values.subtitle,
      categorySlug: values.categorySlug,
      level: levels.includes(values.level as CourseLevel)
        ? (values.level as CourseLevel)
        : "BEGINNER",
      language: "English",
      description: lines(values.description),
      whatYouWillLearn: lines(values.whatYouWillLearn),
      requirements: lines(values.requirements),
    });
    await studioApi.setThumbnail(
      instructorId,
      courseId,
      thumbnail.startsWith(mockFileUrl("")) ? thumbnail : null,
    );
  }, "Basics saved");
}

export async function savePrice(
  instructorId: string,
  courseId: string,
  formData: FormData,
): Promise<ActionResult> {
  if (getBoolean(formData, "free"))
    return attempt(() => studioApi.savePrice(instructorId, courseId, 0), "Price saved");
  const { values, fieldErrors, valid } = validateForm(formData, {
    price: {
      label: "Price",
      required: true,
      pattern: patterns.price,
      patternMessage: "Use a number like 19.99.",
      min: 0.01,
      max: 9999.99,
    },
  });
  if (!valid) return actionError("Check the price.", fieldErrors);
  return attempt(
    () => studioApi.savePrice(instructorId, courseId, Number(values.price)),
    "Price saved",
  );
}

/** Adds a section, or renames one when `sectionId` is given. */
export async function saveSection(
  instructorId: string,
  courseId: string,
  sectionId: string | null,
  formData: FormData,
): Promise<ActionResult> {
  const title = getString(formData, "title");
  if (!title || title.length > 100)
    return actionError("Give the section a title.", { title: "Enter 1 to 100 characters." });
  return sectionId
    ? attempt(
        () => studioApi.renameSection(instructorId, courseId, sectionId, title),
        "Section renamed",
      )
    : attempt(() => studioApi.addSection(instructorId, courseId, title), "Section added");
}

export const removeSection = (instructorId: string, courseId: string, sectionId: string) =>
  attempt(() => studioApi.deleteSection(instructorId, courseId, sectionId), "Section deleted");

export async function saveLecture(
  instructorId: string,
  courseId: string,
  sectionId: string,
  lectureId: string | null,
  formData: FormData,
): Promise<ActionResult> {
  const title = getString(formData, "title");
  const type: Lecture["type"] = getString(formData, "type") === "ARTICLE" ? "ARTICLE" : "VIDEO";
  const article = getString(formData, "article");
  const fieldErrors: Record<string, string> = {};
  if (!title || title.length > 100) fieldErrors.title = "Enter 1 to 100 characters.";
  if (type === "ARTICLE" && !article) fieldErrors.article = "Write the article.";
  if (article.length > 20000) fieldErrors.article = "Keep it under 20,000 characters.";
  if (Object.keys(fieldErrors).length > 0)
    return actionError("Check the highlighted fields.", fieldErrors);
  return attempt(
    () =>
      studioApi.saveLecture(instructorId, courseId, {
        sectionId,
        lectureId: lectureId ?? undefined,
        title,
        type,
        article,
        freePreview: getBoolean(formData, "freePreview"),
      }),
    "Lecture saved",
  );
}

export const removeLecture = (instructorId: string, courseId: string, lectureId: string) =>
  attempt(() => studioApi.deleteLecture(instructorId, courseId, lectureId), "Lecture deleted");

export const reorderCurriculum = (
  instructorId: string,
  courseId: string,
  order: Array<{ id: string; lectures: string[] }>,
) => attempt(() => studioApi.reorder(instructorId, courseId, order));

export function attachVideo(
  instructorId: string,
  courseId: string,
  lectureId: string,
  fileId: string,
  name: string,
  seconds: number,
): Promise<ActionResult> {
  return attempt(async () => {
    const file = uploadedFile(instructorId, fileId, "video");
    // The player reads the type from the file extension.
    const extension = file.type === "video/quicktime" ? "mov" : file.type.slice("video/".length);
    await studioApi.attachVideo(
      instructorId,
      courseId,
      lectureId,
      name.slice(0, 200),
      Number.isFinite(seconds) ? seconds : 60,
      `${mockFileUrl(fileId)}.${extension}`,
    );
  }, "Video uploaded");
}

/**
 * Gives the browser a place to send the video.
 * Mock mode: a ticket for this app. Live mode: a Mux direct-upload URL (`live` is true).
 */
export async function startVideoUpload(
  user: { id: string; roles: Role[] },
  lectureId: string,
  fileName: string,
  type: string,
  size: number,
): Promise<ActionResult<{ id: string; url: string; live: boolean }>> {
  if (env.useMocks) {
    const ticket = await requestUpload(user, "video", type, size);
    if (!ticket.ok || !ticket.data) return actionError(ticket.message ?? "The upload failed.");
    return actionOk({ ...ticket.data, live: false });
  }
  const rules = uploadRules.video;
  if (!(rules.types as readonly string[]).includes(type) || size <= 0 || size > rules.maxBytes) {
    return actionError(`Choose a file in this format: ${rules.label}.`);
  }
  try {
    const upload = await studioApi.createVideoUpload(lectureId, fileName.slice(0, 200));
    return actionOk({ id: upload.uploadId, url: upload.uploadUrl, live: true });
  } catch (error) {
    return actionFromError(error);
  }
}

/**
 * Live mode: saves a picture as the course thumbnail. Mock mode answers `live: false`,
 * and the page uses the old mock ticket flow instead.
 */
export async function uploadThumbnail(
  courseId: string,
  formData: FormData,
): Promise<ActionResult<{ live: boolean }>> {
  if (env.useMocks) return actionOk({ live: false });
  const file = formData.get("file");
  const rules = uploadRules.image;
  if (
    !(file instanceof File) ||
    !(rules.types as readonly string[]).includes(file.type) ||
    file.size <= 0 ||
    file.size > rules.maxBytes
  ) {
    return actionError(`Choose a file in this format: ${rules.label}.`);
  }
  try {
    await studioApi.uploadThumbnail(courseId, file);
    return actionOk({ live: true }, "Picture saved");
  } catch (error) {
    return actionFromError(error);
  }
}

/** Live mode: ask Mux once, so the lecture changes state without a webhook. */
export const syncVideo = (lectureId: string) =>
  attempt(() => studioApi.syncVideo(lectureId), "Video checked");

/** How many video lectures are still waiting for Mux. In live mode this also asks Mux. */
export async function countProcessing(instructorId: string, courseId: string): Promise<number> {
  const course = await getTaughtCourse(instructorId, courseId);
  const lectures = course?.sections.flatMap((s) => s.lectures) ?? [];
  if (env.useMocks) return lectures.filter((l) => l.status === "PROCESSING").length;
  // A lecture with a file name but no video yet is an upload that was started.
  const waiting = lectures.filter(
    (l) =>
      l.type === "VIDEO" &&
      (l.status === "PROCESSING" || (l.status === "UPLOADING" && Boolean(l.videoName))),
  );
  const states = await Promise.all(
    waiting.map(async (l) => {
      try {
        return (await studioApi.syncVideo(l.id)) ?? l.status;
      } catch {
        return l.status; // Mux or the backend is busy: try again on the next poll.
      }
    }),
  );
  return states.filter((state) => state === "UPLOADING" || state === "PROCESSING").length;
}

export const submitForReview = (instructorId: string, courseId: string) =>
  attempt(() => studioApi.submitForReview(instructorId, courseId), "Sent for review");

export const setPublished = (instructorId: string, courseId: string, published: boolean) =>
  attempt(
    () => studioApi.setPublished(instructorId, courseId, published),
    published ? "Published" : "Unpublished",
  );
