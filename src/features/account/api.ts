import "server-only";

import { assertMocks, fail, userById } from "@/mocks/backend/common";
import { db, nextId } from "@/mocks/db";

export async function getProfile(userId: string) {
  assertMocks();
  const { name, email, headline, bio, avatarUrl, roles } = userById(userId);
  return { name, email, headline, bio, avatarUrl, roles: [...roles] };
}

export async function updateProfile(
  userId: string,
  input: { name: string; headline: string; bio: string; avatarUrl: string | null },
) {
  assertMocks();
  Object.assign(userById(userId), input);
  // Courses show the instructor's current name.
  for (const course of db().courses.filter((c) => c.instructorId === userId))
    course.instructorName = input.name;
}

export async function getLatestApplication(userId: string) {
  assertMocks();
  return (
    db()
      .applications.filter((a) => a.userId === userId)
      .at(-1) ?? null
  );
}

export async function createApplication(
  userId: string,
  input: { headline: string; bio: string; expertise: string },
) {
  assertMocks();
  const latest = await getLatestApplication(userId);
  if (latest?.status === "PENDING")
    fail(409, "ALREADY_APPLIED", "Your application is already waiting for review.");
  if (userById(userId).roles.includes("INSTRUCTOR"))
    fail(409, "ALREADY_INSTRUCTOR", "You're already an instructor.");
  db().applications.push({
    id: nextId("app"),
    userId,
    ...input,
    status: "PENDING",
    createdAt: new Date().toISOString(),
  });
}
