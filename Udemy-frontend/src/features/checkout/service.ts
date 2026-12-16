import "server-only";

import type { ActionResult } from "@/lib/action-result";
import { attempt } from "@/lib/run-action";

import { hasEnrolled } from "@/features/learning/api";

import { createFreeOrder, createOrder } from "./api";

/** Creates the order and its KHQR payment; `data` is the payment id. */
export async function placeOrder(userId: string): Promise<ActionResult<string>> {
  let paymentId = "";
  const result = await attempt(async () => {
    paymentId = (await createOrder(userId)).id;
  });
  return { ...result, data: paymentId };
}

/**
 * With the real backend, the enrolment is created a moment after the order (an event travels
 * between two services). Wait for it, so the page we refresh already shows "enrolled".
 */
async function waitForEnrolment(userId: string, courseId: string) {
  for (let i = 0; i < 10; i++) {
    if (await hasEnrolled(userId, courseId)) return;
    await new Promise((resolve) => setTimeout(resolve, 300));
  }
}

export const enrolFree = (userId: string, courseId: string): Promise<ActionResult> =>
  attempt(async () => {
    await createFreeOrder(userId, courseId);
    await waitForEnrolment(userId, courseId);
  }, "You're enrolled");
