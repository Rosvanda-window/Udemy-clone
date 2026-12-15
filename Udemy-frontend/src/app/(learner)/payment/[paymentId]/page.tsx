import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { routes } from "@/config/site";
import { placeOrderAction } from "@/features/checkout/actions";
import { PaymentCard } from "@/features/payment/components/payment-card";
import { getPaymentView } from "@/features/payment/service";
import { isApiError } from "@/lib/api-error";
import { requireUser } from "@/lib/session";

export const metadata: Metadata = { title: "Payment" };

export default async function PaymentPage({ params }: { params: Promise<{ paymentId: string }> }) {
  const { paymentId } = await params;
  const user = await requireUser(routes.payment(paymentId));
  const view = await getPaymentView(user.id, paymentId).catch((error: unknown) => {
    if (isApiError(error) && error.isNotFound) notFound();
    throw error;
  });

  return <PaymentCard {...view} retry={placeOrderAction} />;
}
