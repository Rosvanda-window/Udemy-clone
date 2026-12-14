"use server";

import { redirect } from "next/navigation";

import { routes } from "@/config/site";
import type { ActionResult } from "@/lib/action-result";
import { refresh } from "@/lib/run-action";
import { requireLearner } from "@/lib/session";

import { enrolFree, placeOrder } from "./service";

export async function placeOrderAction(): Promise<ActionResult> {
  const user = await requireLearner(routes.checkout);
  const result = await placeOrder(user.id);
  if (!result.ok || !result.data) return { ok: false, message: result.message };
  redirect(routes.payment(result.data));
}

export async function enrolFreeAction(courseId: string): Promise<ActionResult> {
  const user = await requireLearner();
  return refresh(await enrolFree(user.id, courseId));
}
