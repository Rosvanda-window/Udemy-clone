import Link from "next/link";
import { ShoppingCart } from "lucide-react";

import { ActionButton } from "@/components/common/action-form";
import { CourseThumbnail } from "@/components/common/course-cover";
import { EmptyState, PageHeader } from "@/components/common/page-parts";
import { RatingStars } from "@/components/common/rating-stars";
import { Button } from "@/components/ui/button";
import { routes } from "@/config/site";
import type { CourseSummary } from "@/features/catalog/types";
import type { ActionResult } from "@/lib/action-result";
import { formatPrice } from "@/lib/format";

import { removeFromCartAction } from "../actions";

export function CartView({
  items,
  total,
  moveToWishlist,
}: {
  items: CourseSummary[];
  total: number;
  moveToWishlist: (courseId: string) => Promise<ActionResult>;
}) {
  return (
    <div className="mx-auto max-w-[1340px] px-6 py-8">
      <PageHeader title="Shopping cart" />
      {items.length === 0 ? (
        <EmptyState
          icon={ShoppingCart}
          title="Your cart is empty"
          text="Courses you add will wait here until you check out."
        >
          <Button asChild className="font-bold">
            <Link href={routes.search}>Browse courses</Link>
          </Button>
        </EmptyState>
      ) : (
        <div className="grid grid-cols-[1fr_320px] gap-12">
          <div>
            <p className="border-b pb-2 font-bold">
              {items.length} {items.length === 1 ? "course" : "courses"} in cart
            </p>
            <ul>
              {items.map((course) => (
                <li
                  key={course.id}
                  className="grid grid-cols-[160px_1fr_140px_90px] gap-4 border-b py-4"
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
                    <ActionButton
                      variant="link"
                      action={removeFromCartAction.bind(null, course.id)}
                    >
                      Remove
                    </ActionButton>
                    <ActionButton variant="link" action={moveToWishlist.bind(null, course.id)}>
                      Move to wishlist
                    </ActionButton>
                  </div>
                  <p className="text-right font-bold">{formatPrice(course.price)}</p>
                </li>
              ))}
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
      )}
    </div>
  );
}
