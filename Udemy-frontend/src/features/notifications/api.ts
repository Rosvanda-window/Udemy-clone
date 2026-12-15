import "server-only";

import { assertMocks } from "@/mocks/backend/common";
import { db } from "@/mocks/db";

export async function getNotifications(userId: string) {
  assertMocks();
  return db()
    .notifications.filter((n) => n.userId === userId)
    .slice(0, 10)
    .map((n) => ({ ...n }));
}

export async function markAllRead(userId: string) {
  assertMocks();
  for (const note of db().notifications) if (note.userId === userId) note.read = true;
}
