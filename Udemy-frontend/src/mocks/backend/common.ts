import { ApiError } from "@/lib/api-error";
import { env } from "@/config/env";

import { db, nextId } from "../db";

export function assertMocks(): void {
  if (!env.useMocks) {
    throw new Error(
      "This API is not connected to the gateway yet. Set USE_MOCKS=true in .env.local.",
    );
  }
}

export function fail(
  status: number,
  code: string,
  message: string,
  fieldErrors?: Record<string, string>,
): never {
  throw new ApiError({ status, code, message, fieldErrors });
}

export function courseById(courseId: string) {
  return (
    db().courses.find((c) => c.id === courseId) ??
    fail(404, "COURSE_NOT_FOUND", "That course doesn't exist.")
  );
}

export function userById(userId: string) {
  return (
    db().users.find((u) => u.id === userId) ??
    fail(401, "UNKNOWN_USER", "Your session has ended. Log in again.")
  );
}

export function isEnrolled(userId: string, courseId: string): boolean {
  return db().enrollments.some((e) => e.userId === userId && e.courseId === courseId);
}

export function notify(userId: string, title: string, body: string, href: string): void {
  db().notifications.unshift({
    id: nextId("note"),
    userId,
    title,
    body,
    href,
    createdAt: new Date().toISOString(),
    read: false,
  });
}
