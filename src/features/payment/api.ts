import "server-only";

import { getPayment, simulatePayment } from "@/mocks/backend/commerce";
import { assertMocks } from "@/mocks/backend/common";
import { db } from "@/mocks/db";

export async function fetchPayment(userId: string, paymentId: string) {
  assertMocks();
  const payment = getPayment(userId, paymentId);
  const order = db().orders.find((o) => o.id === payment.orderId)!;
  return { payment: { ...payment }, order };
}

export async function fakeBankResult(
  userId: string,
  paymentId: string,
  outcome: "PAID" | "EXPIRED",
) {
  assertMocks();
  simulatePayment(userId, paymentId, outcome);
}
