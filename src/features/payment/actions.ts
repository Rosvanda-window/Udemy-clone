"use server";

import type { ActionResult } from "@/lib/action-result";
import { refresh } from "@/lib/run-action";
import { requireUser } from "@/lib/session";

import { getPaymentStatus, simulateBank } from "./service";

export async function paymentStatusAction(paymentId: string) {
  const user = await requireUser();
  return getPaymentStatus(user.id, paymentId);
}

export async function simulatePaymentAction(
  paymentId: string,
  outcome: "PAID" | "EXPIRED",
): Promise<ActionResult> {
  const user = await requireUser();
  return refresh(await simulateBank(user.id, paymentId, outcome === "PAID" ? "PAID" : "EXPIRED"));
}
