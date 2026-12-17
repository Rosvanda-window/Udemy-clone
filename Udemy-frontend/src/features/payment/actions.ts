"use server";

import type { ActionResult } from "@/lib/action-result";
import { refresh } from "@/lib/run-action";
import { requireLearner } from "@/lib/session";

import { cancelPayment, getPaymentStatus, simulateBank } from "./service";

export async function paymentStatusAction(paymentId: string) {
  const user = await requireLearner();
  return getPaymentStatus(user.id, paymentId);
}

export async function simulatePaymentAction(
  paymentId: string,
  outcome: "PAID" | "EXPIRED",
): Promise<ActionResult> {
  const user = await requireLearner();
  return refresh(await simulateBank(user.id, paymentId, outcome === "PAID" ? "PAID" : "EXPIRED"));
}

export async function cancelPaymentAction(paymentId: string): Promise<ActionResult> {
  const user = await requireLearner();
  return refresh(await cancelPayment(user.id, paymentId));
}
