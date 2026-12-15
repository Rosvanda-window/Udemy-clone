import "server-only";

import type { ActionResult } from "@/lib/action-result";
import { attempt } from "@/lib/run-action";

import { createFreeOrder, createOrder } from "./api";

/** Creates the order and its KHQR payment; `data` is the payment id. */
export async function placeOrder(userId: string): Promise<ActionResult<string>> {
  let paymentId = "";
  const result = await attempt(async () => {
    paymentId = (await createOrder(userId)).id;
  });
  return { ...result, data: paymentId };
}

export const enrolFree = (userId: string, courseId: string): Promise<ActionResult> =>
  attempt(() => createFreeOrder(userId, courseId), "You're enrolled");
