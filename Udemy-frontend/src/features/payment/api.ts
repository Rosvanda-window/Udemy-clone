import "server-only";

import * as live from "@/features/checkout/live";
import { env } from "@/config/env";
import { ApiError } from "@/lib/api-error";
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

/**
 * Stands in for Bakong. Mock mode does both outcomes. With the real backend only "paid" can be
 * simulated, only when DEV_PAYMENT_SIMULATION is on, and only for the buyer of this payment.
 */
export async function fakeBankResult(
  userId: string,
  paymentId: string,
  outcome: "PAID" | "EXPIRED",
) {
  if (!env.useMocks) {
    if (!env.devPaymentSimulation) {
      throw new ApiError({
        status: 403,
        code: "SIMULATION_OFF",
        message: "Test payments are switched off.",
      });
    }
    if (outcome !== "PAID") {
      throw new ApiError({
        status: 400,
        code: "ONLY_PAID_CAN_BE_SIMULATED",
        message: "A code expires by itself after 10 minutes.",
      });
    }
    await live.getPayment(paymentId, userId); // 404 unless this is the buyer's own payment
    await live.simulatePaid(paymentId);
    return;
  }
  assertMocks();
  simulatePayment(userId, paymentId, outcome);
}

/** The buyer cancels an unpaid payment. The order is cancelled with it. */
export async function cancelPaymentFor(userId: string, paymentId: string) {
  if (!env.useMocks) {
    await live.getPayment(paymentId, userId); // 404 unless this is the buyer's own payment
    await live.cancelPayment(paymentId);
    return;
  }
  assertMocks();
  simulatePayment(userId, paymentId, "EXPIRED");
}
