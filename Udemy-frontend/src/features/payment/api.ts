import "server-only";

import * as live from "@/features/checkout/live";
import { env } from "@/config/env";
import { getPayment, simulatePayment } from "@/mocks/backend/commerce";
import { assertMocks } from "@/mocks/backend/common";
import { db } from "@/mocks/db";

export async function fetchPayment(userId: string, paymentId: string) {
  if (!env.useMocks) {
    const payment = await live.getPayment(paymentId, userId);
    return { payment, order: await live.getOrder(payment.orderId) };
  }
  assertMocks();
  const payment = getPayment(userId, paymentId);
  const order = db().orders.find((o) => o.id === payment.orderId)!;
  return { payment: { ...payment }, order };
}

/** Mock mode only: Bakong decides in live mode. */
export async function fakeBankResult(
  userId: string,
  paymentId: string,
  outcome: "PAID" | "EXPIRED",
) {
  assertMocks();
  simulatePayment(userId, paymentId, outcome);
}
