import Link from "next/link";
import { QrCode } from "lucide-react";

import { PageHeader } from "@/components/common/page-parts";
import { ActionButton } from "@/components/common/action-form";
import { routes } from "@/config/site";
import type { CourseSummary } from "@/features/catalog/types";
import type { ActionResult } from "@/lib/action-result";
import { formatPrice } from "@/lib/format";

export function CheckoutView({
  items,
  total,
  placeOrder,
}: {
  items: CourseSummary[];
  total: number;
  placeOrder: () => Promise<ActionResult>;
}) {
  return (
    <div className="mx-auto max-w-2xl px-6 py-10">
      <PageHeader title="Checkout">
        <Link href={routes.cart} className="text-sm font-bold text-primary underline">
          Back to cart
        </Link>
      </PageHeader>
      <ul className="rounded-lg border">
        {items.map((course) => (
          <li key={course.id} className="flex justify-between gap-4 border-b px-5 py-4 text-sm">
            <span>{course.title}</span>
            <span className="font-bold">{formatPrice(course.price)}</span>
          </li>
        ))}
        <li className="flex justify-between px-5 py-4 text-lg font-bold">
          <span>Total (USD)</span>
          <span>{formatPrice(total)}</span>
        </li>
      </ul>
      <p className="mt-6 text-sm text-muted-foreground">
        You pay by scanning a Bakong KHQR code. The code is valid for 10 minutes.
      </p>
      <ActionButton className="mt-4 h-12 w-full text-base font-bold" action={placeOrder}>
        <QrCode aria-hidden />
        Pay with Bakong KHQR
      </ActionButton>
    </div>
  );
}
