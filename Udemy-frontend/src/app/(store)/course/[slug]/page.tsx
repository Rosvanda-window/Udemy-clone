import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { addToCartAction } from "@/features/cart/actions";
import { PurchaseActions } from "@/features/cart/components/purchase-actions";
import { getPurchaseView } from "@/features/cart/service";
import { CourseDetail } from "@/features/catalog";
import { getCourseView } from "@/features/catalog/service";
import { enrolFreeAction } from "@/features/checkout/actions";
import { getMyReview } from "@/features/reviews/api";
import { ReviewForm } from "@/features/reviews/components/review-form";
import { WishlistButton } from "@/features/wishlist/components/wishlist-button";
import { formatPrice } from "@/lib/format";
import { getCurrentUser } from "@/lib/session";

interface Props {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const view = await getCourseView((await params).slug);
  return { title: view?.course.title ?? "Course not found" };
}

export default async function CoursePage({ params }: Props) {
  const [view, user] = await Promise.all([getCourseView((await params).slug), getCurrentUser()]);
  if (!view) notFound();

  const { course } = view;
  const { state, enrolled, own, wished } = await getPurchaseView(user, course);
  if (course.status !== "PUBLISHED" && !enrolled && !own && !user?.roles.includes("ADMIN"))
    notFound();
  const review = user && enrolled ? await getMyReview(user.id, course.id) : null;

  return (
    <CourseDetail
      {...view}
      priceLabel={enrolled ? "You're enrolled" : formatPrice(course.price)}
      purchase={
        <PurchaseActions
          state={state}
          free={course.price === 0}
          courseId={course.id}
          courseSlug={course.slug}
          addToCart={addToCartAction.bind(null, course.id)}
          enrol={enrolFreeAction.bind(null, course.id)}
          wishlist={
            user && state !== "admin" && <WishlistButton courseId={course.id} wished={wished} />
          }
        />
      }
      reviewForm={user && enrolled && <ReviewForm courseId={course.id} review={review} />}
    />
  );
}
