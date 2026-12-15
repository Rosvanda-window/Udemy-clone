import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { routes } from "@/config/site";
import { placeOrderAction } from "@/features/checkout/actions";
import { getCartView } from "@/features/cart/service";
import { CheckoutView } from "@/features/checkout/components/checkout-view";
import { requireUser } from "@/lib/session";

export const metadata: Metadata = { title: "Checkout" };

export default async function CheckoutPage() {
  const user = await requireUser(routes.checkout);
  const view = await getCartView(user.id);
  if (view.items.length === 0) redirect(routes.cart);

  return <CheckoutView {...view} placeOrder={placeOrderAction} />;
}
