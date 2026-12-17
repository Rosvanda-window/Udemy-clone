import "server-only";

import { env } from "@/config/env";
import { assertMocks } from "@/mocks/backend/common";
import { db } from "@/mocks/db";

/**
 * Mock-mode notifications. In live mode the bell reads the Knock in-app feed in the browser
 * (see knock-notification-bell.tsx); without Knock keys the list is empty, so the header still works.
 */
export async function getNotifications(userId: string) {
  if (!env.useMocks) return [];
  assertMocks();
  return db()
    .notifications.filter((n) => n.userId === userId)
    .slice(0, 10)
    .map((n) => ({ ...n }));
}

export async function markAllRead(userId: string) {
  if (!env.useMocks) return;
  assertMocks();
  for (const note of db().notifications) if (note.userId === userId) note.read = true;
}
