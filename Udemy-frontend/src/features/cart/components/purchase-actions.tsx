import type { ReactNode } from "react";
import Link from "next/link";

import { ActionButton } from "@/components/common/action-form";
import { Button } from "@/components/ui/button";
import { routes } from "@/config/site";

export type PurchaseState =
  "guest" | "enrolled" | "own" | "inCart" | "buy" | "unavailable" | "admin";

const big = "h-12 flex-1 text-base font-bold";

/** The buy buttons on the course page. `enrol` and `addToCart` are bound server actions. */
export function PurchaseActions({
  state,
  free,
  courseId,
  courseSlug,
  addToCart,
  enrol,
  wishlist,
}: {
  state: PurchaseState;
  free: boolean;
  courseId: string;
  courseSlug: string;
  addToCart: () => Promise<import("@/lib/action-result").ActionResult>;
  enrol: () => Promise<import("@/lib/action-result").ActionResult>;
  wishlist: ReactNode;
}) {
  if (state === "enrolled" || state === "own") {
    return (
      <Button asChild className="h-12 w-full text-base font-bold">
        <Link href={state === "own" ? routes.studioCourse(courseId) : routes.learn(courseId)}>
          {state === "own" ? "Edit your course" : "Go to course"}
        </Link>
      </Button>
    );
  }
  if (state === "admin")
    return (
      <p className="text-sm text-muted-foreground">Admin accounts can&apos;t buy or enroll.</p>
    );
  if (state === "unavailable")
    return <p className="text-sm text-muted-foreground">This course isn&apos;t on sale.</p>;

  const label = free ? "Enroll now" : "Add to cart";
  return (
    <div className="flex gap-2">
      {state === "guest" && (
        <Button asChild className={big}>
          <a href={`${routes.signIn}?callbackUrl=${encodeURIComponent(routes.course(courseSlug))}`}>
            {label}
          </a>
        </Button>
      )}
      {state === "inCart" && (
        <Button asChild className={big}>
          <Link href={routes.cart}>Go to cart</Link>
        </Button>
      )}
      {state === "buy" && (
        <ActionButton
          className={big}
          pendingLabel={free ? "Enrolling…" : "Adding…"}
          action={free ? enrol : addToCart}
        >
          {label}
        </ActionButton>
      )}
      {wishlist}
    </div>
  );
}
