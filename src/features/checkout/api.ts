import "server-only";

import { checkout, enrolFree } from "@/mocks/backend/commerce";
import { assertMocks } from "@/mocks/backend/common";
import { db } from "@/mocks/db";

/** Newest first. */
export async function getOrders(userId: string) {
  assertMocks();
  return db()
    .orders.filter((o) => o.userId === userId)
    .map((o) => ({ ...o }))
    .reverse();
}

export async function createOrder(userId: string) {
  assertMocks();
  return checkout(userId);
}

export async function createFreeOrder(userId: string, courseId: string) {
  assertMocks();
  enrolFree(userId, courseId);
}
