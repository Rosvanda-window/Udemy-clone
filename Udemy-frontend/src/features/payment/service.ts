import "server-only";

import { env } from "@/config/env";
import type { ActionResult } from "@/lib/action-result";
import { attempt } from "@/lib/run-action";

import { cancelPaymentFor, fakeBankResult, fetchPayment } from "./api";

export async function getPaymentView(userId: string, paymentId: string) {
  const { payment, order } = await fetchPayment(userId, paymentId);
  return {
    paymentId,
    orderNumber: order.orderNumber,
    items: order.items,
    amount: payment.amount,
    qr: payment.qr,
    expiresAt: payment.expiresAt,
    initialStatus: payment.status,
    // The "simulate payment" button: mock mode, or dev mode with the real backend.
    testMode: env.useMocks || env.devPaymentSimulation,
    // Only the mock can end a code early.
    testExpiry: env.useMocks,
  };
}

export async function getPaymentStatus(userId: string, paymentId: string) {
  return (await fetchPayment(userId, paymentId)).payment.status;
}

/** Mock mode only (api.ts refuses otherwise): stands in for Bakong. */
export const simulateBank = (
  userId: string,
  paymentId: string,
  outcome: "PAID" | "EXPIRED",
): Promise<ActionResult> => attempt(() => fakeBankResult(userId, paymentId, outcome));

export const cancelPayment = (userId: string, paymentId: string): Promise<ActionResult> =>
  attempt(() => cancelPaymentFor(userId, paymentId));
