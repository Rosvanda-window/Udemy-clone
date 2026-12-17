import "server-only";

import { type ApiOrder, toOrderRecord } from "@/features/admin/live";
import { env } from "@/config/env";
import { ApiError } from "@/lib/api-error";
import { api } from "@/lib/api-client";
import { type BackendPage, readAllPages } from "@/lib/api-page";

/** payment-service `PaymentResponse`, as order-service passes it on. */
export interface ApiPayment {
  id: string;
  orderId: string;
  orderNumber: string;
  status: "PENDING" | "PAID" | "EXPIRED";
  amount: number;
  qr: string;
  merchantName: string;
  expiresAt: string | null;
  paidAt: string | null;
}

interface ApiCheckout {
  order: ApiOrder;
  payment: ApiPayment;
}

/** The payment card counts down, so the time becomes milliseconds. */
export function toPaymentRecord(payment: ApiPayment, userId: string) {
  return {
    id: payment.id,
    orderId: payment.orderId,
    userId,
    amount: Number(payment.amount ?? 0),
    status: payment.status,
    qr: payment.qr ?? "",
    expiresAt: payment.expiresAt ? Date.parse(payment.expiresAt) : Date.now(),
  };
}

/** Newest first, like the mock. */
export async function getOrders() {
  const items = await readAllPages<ApiOrder>((page, size) =>
    api.get<BackendPage<ApiOrder>>("/api/v1/orders", { query: { page, size } }),
  );
  return items.map(toOrderRecord);
}

export async function createOrder(userId: string) {
  const result = await api.post<ApiCheckout>("/api/v1/orders/checkout");
  return toPaymentRecord(result.payment, userId);
}

export async function createFreeOrder(courseId: string) {
  await api.post("/api/v1/orders/free", { courseId });
}

export async function getPayment(paymentId: string, userId: string) {
  const payment = await api.get<ApiPayment>(`/api/v1/payments/${paymentId}`);
  return toPaymentRecord(payment, userId);
}

/** The buyer gives up on an unpaid payment. The bank is asked first, so a paid one stays paid. */
export async function cancelPayment(paymentId: string) {
  await api.post(`/api/v1/payments/${paymentId}/cancel`);
}

export async function getOrder(orderId: string) {
  return toOrderRecord(await api.get<ApiOrder>(`/api/v1/orders/${orderId}`));
}

/**
 * Dev only. Tells payment-service that Bakong said "paid". The endpoint exists only when the
 * backend runs with PAYMENT_DEV_SIMULATION=true, and it is not behind the gateway.
 */
export async function simulatePaid(paymentId: string) {
  let response: Response;
  try {
    response = await fetch(
      `${env.paymentServiceUrl}/internal/payments/${paymentId}/simulate-paid`,
      {
        method: "POST",
        headers: { "X-Internal-Key": env.internalApiKey },
        cache: "no-store",
      },
    );
  } catch {
    throw new ApiError({
      status: 502,
      code: "PAYMENT_SERVICE_UNREACHABLE",
      message: "Payment service did not answer. Is it running?",
    });
  }
  if (!response.ok) {
    throw new ApiError({
      status: response.status,
      code: "PAYMENT_SIMULATION_FAILED",
      message:
        "The test payment was refused. Start payment-service with PAYMENT_DEV_SIMULATION=true.",
    });
  }
}
