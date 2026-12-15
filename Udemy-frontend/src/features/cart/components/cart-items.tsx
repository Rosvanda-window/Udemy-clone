"use client";

import { useOptimistic, useTransition } from "react";
import Link from "next/link";
import { ShoppingCart } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";

import { reportResult } from "@/components/common/action-form";
import { CourseThumbnail } from "@/components/common/course-cover";
import { EmptyState } from "@/components/common/page-parts";
import { RatingStars } from "@/components/common/rating-stars";
import { Button } from "@/components/ui/button";
import { routes } from "@/config/site";
import type { CourseSummary } from "@/features/catalog/types";
import type { ActionResult } from "@/lib/action-result";
import { formatPrice, roundMoney } from "@/lib/format";
import { springs, transitions } from "@/lib/motion";

type Action = (courseId: string) => Promise<ActionResult>;

/**
 * The cart list. A removed course leaves at once (optimistic) and slides out while the
 * rest move up; if the server refuses, React puts the row back.
 */
export function CartItems({
  items,
  remove,
  add,
  moveToWishlist,
  moveToCart,
}: {
  items: CourseSummary[];
  remove: Action;
  add: Action;
  moveToWishlist: Action;
  moveToCart: Action;
}) {
  const [shown, hide] = useOptimistic(items, (list, id: string) =>
    list.filter((course) => course.id !== id),
  );
  const [pending, startTransition] = useTransition();

  const run = (courseId: string, action: Action, undo: Action) =>
    startTransition(async () => {
      hide(courseId);
      const result = await action(courseId);
      reportResult(result, {
        label: "Undo",
        onClick: () => startTransition(async () => void reportResult(await undo(courseId))),
      });
    });

  const total = roundMoney(shown.reduce((sum, course) => sum + course.price, 0));

  if (shown.length === 0) {
    return (
      <EmptyState
        icon={ShoppingCart}
        title="Your cart is empty"
        text="Courses you add will wait here until you check out."
      >
        <Button asChild className="font-bold">
          <Link href={routes.search}>Browse courses</Link>
        </Button>
      </EmptyState>
    );
  }

  return (
    <div className="grid grid-cols-[1fr_320px] gap-12">
      <div>
        <p className="border-b pb-2 font-bold" aria-live="polite">
          {shown.length} {shown.length === 1 ? "course" : "courses"} in cart
        </p>
        <ul>
          <AnimatePresence initial={false} mode="popLayout">
            {shown.map((course) => (
              <motion.li
                key={course.id}
                layout="position"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0, x: -24, transition: transitions.exit }}
                transition={springs.gentle}
                className="grid grid-cols-[160px_1fr_140px_90px] gap-4 border-b bg-background py-4"
              >
                <div className="aspect-video overflow-hidden rounded-md">
                  <CourseThumbnail course={course} />
                </div>
                <div className="space-y-1">
                  <Link href={routes.course(course.slug)} className="font-bold hover:underline">
                    {course.title}
                  </Link>
                  <p className="text-xs text-muted-foreground">{course.instructorName}</p>
                  <RatingStars rating={course.rating} reviewCount={course.reviewCount} />
                </div>
                <div className="flex flex-col items-end">
                  <Button
                    variant="link"
                    disabled={pending}
                    onClick={() => run(course.id, remove, add)}
                  >
                    Remove
                  </Button>
                  <Button
                    variant="link"
                    disabled={pending}
                    onClick={() => run(course.id, moveToWishlist, moveToCart)}
                  >
                    Move to wishlist
                  </Button>
                </div>
                <p className="text-right font-bold">{formatPrice(course.price)}</p>
              </motion.li>
            ))}
          </AnimatePresence>
        </ul>
      </div>
      <aside aria-label="Order total" className="space-y-4">
        <p className="font-bold text-muted-foreground">Total</p>
        <p className="font-display text-4xl font-extrabold">{formatPrice(total)}</p>
        <Button asChild className="h-12 w-full text-base font-bold">
          <Link href={routes.checkout}>Checkout</Link>
        </Button>
      </aside>
    </div>
  );
}
