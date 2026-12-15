import "server-only";

import type { CourseLevel, Lecture } from "@/features/catalog/types";
import { mockFileUrl } from "@/features/uploads/rules";
import { actionError, type ActionResult } from "@/lib/action-result";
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

/** How many lectures are still processing. */
export async function countProcessing(instructorId: string, courseId: string): Promise<number> {
  const course = await getTaughtCourse(instructorId, courseId);
  return (
    course?.sections.flatMap((s) => s.lectures).filter((l) => l.status === "PROCESSING").length ?? 0
  );
}

export const submitForReview = (instructorId: string, courseId: string) =>
  attempt(() => studioApi.submitForReview(instructorId, courseId), "Sent for review");

export const setPublished = (instructorId: string, courseId: string, published: boolean) =>
  attempt(
    () => studioApi.setPublished(instructorId, courseId, published),
    published ? "Published" : "Unpublished",
  );
