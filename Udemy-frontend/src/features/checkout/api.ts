import "server-only";

import { env } from "@/config/env";
import { checkout, enrolFree } from "@/mocks/backend/commerce";
import { assertMocks } from "@/mocks/backend/common";
import { db } from "@/mocks/db";

import * as live from "./live";

/** Newest first. */
export async function getOrders(userId: string) {
  if (!env.useMocks) return live.getOrders();
  assertMocks();
  return db()
    .orders.filter((o) => o.userId === userId)
    .map((o) => ({ ...o }))
    .reverse();
}

export async function createOrder(userId: string) {
  if (!env.useMocks) return live.createOrder(userId);
  assertMocks();
  return checkout(userId);
}

export async function createFreeOrder(userId: string, courseId: string) {
  if (!env.useMocks) return live.createFreeOrder(courseId);
  assertMocks();
  enrolFree(userId, courseId);
}
