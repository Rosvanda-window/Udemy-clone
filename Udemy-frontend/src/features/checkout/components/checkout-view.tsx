import Link from "next/link";
import { QrCode } from "lucide-react";

import { CourseThumbnail } from "@/components/common/course-cover";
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
          <li
            key={course.id}
            className="flex items-center justify-between gap-4 border-b px-5 py-4 text-sm"
          >
            <div className="aspect-video w-24 shrink-0 overflow-hidden rounded-md">
              <CourseThumbnail course={course} />
            </div>
            <div className="min-w-0 flex-1">
              <p className="font-bold">{course.title}</p>
              <p className="text-xs text-muted-foreground">{course.instructorName}</p>
            </div>
            <span className="font-bold">{formatPrice(course.price)}</span>
          </li>
        ))}
        <li className="flex justify-between px-5 py-4 text-lg font-bold">
          <span>Total (USD)</span>
          <span>{formatPrice(total)}</span>
        </li>
      </ul>
      <p className="mt-6 text-sm text-muted-foreground">
        You pay by scanning a Bakong KHQR code. The 10 minutes start as soon as you click the button
        below, so have your banking app ready.
      </p>
      <ActionButton
        className="mt-4 h-12 w-full text-base font-bold"
        pendingLabel="Creating your QR code…"
        action={placeOrder}
      >
        <QrCode aria-hidden />
        Pay with Bakong KHQR
      </ActionButton>
    </div>
  );
}
