import "server-only";

import { type ApiCourseDetail, type ApiCourseSummary, toRecord } from "@/features/catalog/live";
import type { CourseRecord, Lecture } from "@/features/catalog/types";
import { ApiError } from "@/lib/api-error";
import { api } from "@/lib/api-client";
import { type BackendPage, orNull, readAllPages } from "@/lib/api-page";

import type { BasicsInput } from "@/mocks/backend/studio";

/** course-service `CourseRequest`: one body holds the whole course. */
interface CourseBody {
  title: string;
  subtitle: string | null;
  description: string | null;
  categorySlug: string | null;
  level: CourseRecord["level"];
  language: string;
  price: number;
  whatYouWillLearn: string[];
  requirements: string[];
  thumbnailKey: string | null;
}

async function detail(courseId: string): Promise<ApiCourseDetail> {
  return api.get<ApiCourseDetail>(`/api/v1/instructor/courses/${courseId}`);
}

/**
 * The backend saves a course in one piece, so an edit of the basics or of the
 * price starts from what is stored and changes only its own fields.
 */
function bodyOf(course: ApiCourseDetail, changes: Partial<CourseBody>): CourseBody {
  return {
    title: course.title,
    subtitle: course.subtitle,
    description: course.description,
    categorySlug: course.categorySlug,
    level: course.level,
    language: course.language ?? "English",
    price: Number(course.price ?? 0),
    whatYouWillLearn: course.whatYouWillLearn ?? [],
    requirements: course.requirements ?? [],
    thumbnailKey: course.thumbnailKey,
    ...changes,
  };
}

export async function getTaughtCourses(): Promise<CourseRecord[]> {
  const items = await readAllPages<ApiCourseSummary>((page, size) =>
    api.get<BackendPage<ApiCourseSummary>>("/api/v1/instructor/courses", {
      query: { page, size },
    }),
  );
  // The list rows need the curriculum too (the studio shows lecture counts).
  const courses = await Promise.all(items.map((course) => orNull(detail(course.id))));
  return courses.flatMap((course) => (course ? [toRecord(course)] : []));
}

export async function getTaughtCourse(courseId: string): Promise<CourseRecord | null> {
  const course = await orNull(detail(courseId));
  return course ? toRecord(course) : null;
}

export async function listStudioCategories() {
  const categories = await api.get<Array<{ slug: string; name: string }>>("/api/v1/categories", {
    authenticated: false,
  });
  return categories.map(({ slug, name }) => ({ slug, name }));
}

/** Returns the new course id. */
export async function createCourse(title: string, categorySlug: string): Promise<string> {
  const created = await api.post<ApiCourseDetail>("/api/v1/instructor/courses", {
    title,
    categorySlug,
    level: "ALL_LEVELS",
    language: "English",
    price: 0,
    whatYouWillLearn: [],
    requirements: [],
  });
  return created.id;
}

export async function saveBasics(courseId: string, input: BasicsInput) {
  const course = await detail(courseId);
  await api.put(
    `/api/v1/instructor/courses/${courseId}`,
    bodyOf(course, {
      title: input.title,
      subtitle: input.subtitle,
      categorySlug: input.categorySlug,
      level: input.level,
      language: input.language,
      // The backend keeps the description as one text.
      description: input.description.join("\n"),
      whatYouWillLearn: input.whatYouWillLearn,
      requirements: input.requirements,
    }),
  );
}

export async function savePrice(courseId: string, price: number) {
  const course = await detail(courseId);
  await api.put(`/api/v1/instructor/courses/${courseId}`, bodyOf(course, { price }));
}

export async function addSection(courseId: string, title: string) {
  await api.post(`/api/v1/instructor/courses/${courseId}/sections`, { title });
}

export async function renameSection(sectionId: string, title: string) {
  await api.put(`/api/v1/instructor/sections/${sectionId}`, { title });
}

export async function deleteSection(sectionId: string) {
  await api.delete(`/api/v1/instructor/sections/${sectionId}`);
}

export async function saveLecture(input: {
  sectionId: string;
  lectureId?: string;
  title: string;
  type: Lecture["type"];
  article: string;
  freePreview: boolean;
}) {
  if (input.lectureId) {
    // The backend does not change a lecture's type after it is created.
    await api.put(`/api/v1/instructor/lectures/${input.lectureId}`, {
      title: input.title,
      freePreview: input.freePreview,
      article: input.type === "ARTICLE" ? input.article : null,
    });
    return;
  }
  await api.post(`/api/v1/instructor/sections/${input.sectionId}/lectures`, {
    title: input.title,
    type: input.type,
    freePreview: input.freePreview,
    article: input.type === "ARTICLE" ? input.article : null,
  });
}

export async function deleteLecture(lectureId: string) {
  await api.delete(`/api/v1/instructor/lectures/${lectureId}`);
}

/** Sections first, then the lectures inside each section. */
export async function reorder(courseId: string, order: Array<{ id: string; lectures: string[] }>) {
  await api.put(`/api/v1/instructor/courses/${courseId}/sections/order`, {
    ids: order.map((section) => section.id),
  });
  for (const section of order) {
    if (section.lectures.length > 0) {
      await api.put(`/api/v1/instructor/sections/${section.id}/lectures/order`, {
        ids: section.lectures,
      });
    }
  }
}

export async function submitForReview(courseId: string) {
  await api.post(`/api/v1/instructor/courses/${courseId}/submit`);
}

export async function setPublished(courseId: string, published: boolean) {
  await api.post(`/api/v1/instructor/courses/${courseId}/${published ? "publish" : "unpublish"}`);
}

/** Mock mode finishes an upload with a second call; the real one never does (Mux tells the backend). */
export async function attachVideo(): Promise<never> {
  throw new ApiError({
    status: 400,
    code: "NOT_USED_IN_LIVE_MODE",
    message: "In live mode a video is sent straight to Mux.",
  });
}

/**
 * Saves a picture as the course thumbnail: asks the backend for an upload address, sends the file
 * to the storage server from here (the browser never talks to storage), then saves the key.
 */
export async function uploadThumbnail(courseId: string, file: File) {
  const target = await api.post<{ uploadUrl: string; key: string; contentType: string }>(
    `/api/v1/instructor/courses/${courseId}/thumbnail-upload`,
    { contentType: file.type },
  );
  let stored: Response;
  try {
    stored = await fetch(target.uploadUrl, {
      method: "PUT",
      headers: { "Content-Type": target.contentType },
      body: await file.arrayBuffer(),
    });
  } catch {
    stored = new Response(null, { status: 502 });
  }
  if (!stored.ok) {
    throw new ApiError({
      status: 502,
      code: "UPLOAD_FAILED",
      message: "The picture could not be saved. Try again in a moment.",
    });
  }
  const course = await detail(courseId);
  await api.put(
    `/api/v1/instructor/courses/${courseId}`,
    bodyOf(course, { thumbnailKey: target.key }),
  );
}

/** Starts a Mux direct upload. The browser sends the file to `uploadUrl`. */
export async function createVideoUpload(lectureId: string, fileName: string) {
  return api.post<{ uploadId: string; uploadUrl: string }>(
    `/api/v1/instructor/lectures/${lectureId}/video-upload`,
    { fileName },
  );
}

/** Asks the backend to check Mux. Returns the lecture status afterwards. */
export async function syncVideo(lectureId: string) {
  const lecture = await api.post<{ status: "UPLOADING" | "PROCESSING" | "READY" | "ERROR" }>(
    `/api/v1/instructor/lectures/${lectureId}/video-sync`,
  );
  return lecture.status;
}
