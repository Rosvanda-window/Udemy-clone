import Link from "next/link";
import { Heart } from "lucide-react";

import { ActionButton } from "@/components/common/action-form";
import { OfferCard } from "@/components/common/offer-card";
import { WelcomeBanner } from "@/components/common/welcome-banner";
import { Button } from "@/components/ui/button";
import { routes } from "@/config/site";
import { addToCartAction } from "@/features/cart/actions";
import { CategoryTabs, CategoryTiles, CourseRow, CourseSlider, Hero } from "@/features/catalog";
import { levelLabels } from "@/features/catalog/filters";
import { getHomeView } from "@/features/catalog/service";
import type { CourseSummary } from "@/features/catalog/types";
import { enrolFreeAction } from "@/features/checkout/actions";
import { ContinueLearning } from "@/features/learning/components/continue-learning";
import { WishlistButton } from "@/features/wishlist/components/wishlist-button";
import { hasRole } from "@/lib/roles";
import { getCurrentUser } from "@/lib/session";

const cardButton = "border-primary font-bold text-primary";

export default async function HomePage() {
  const user = await getCurrentUser();
  const admin = hasRole(user?.roles, "ADMIN");
  const view = await getHomeView(admin ? undefined : user?.id);

  /** One card design for every row on this page. */
  const renderCard = (
    course: CourseSummary & { instructorId?: string; whatYouWillLearn?: string[] },
  ) => {
    const signIn = `${routes.signIn}?callbackUrl=${encodeURIComponent(routes.course(course.slug))}`;
    const label = course.price === 0 ? "Enroll now" : "Add to cart";
    const linkButton = (href: string, text: string) => (
      <Button asChild variant="outline" className={cardButton}>
        <Link href={href}>{text}</Link>
      </Button>
    );

    let action;
    let wishlist = null;
    if (admin) {
      action = linkButton(routes.course(course.slug), "View course");
    } else if (!view.learner) {
      // Plain anchors: /sign-in is a route handler that opens the login page.
      action = (
        <Button asChild variant="outline" className={cardButton}>
          <a href={signIn}>{label}</a>
        </Button>
      );
      wishlist = (
        <Button asChild variant="outline" className="size-8 rounded-full">
          <a href={signIn} aria-label="Add to wishlist">
            <Heart className="size-5" aria-hidden />
          </a>
        </Button>
      );
    } else if (view.learner.enrolled.has(course.id)) {
      action = linkButton(routes.learn(course.id), "Go to course");
    } else if (course.instructorId === user?.id) {
      action = linkButton(routes.studioCourse(course.id), "Edit course");
    } else {
      wishlist = (
        <WishlistButton
          courseId={course.id}
          wished={view.learner.wished.has(course.id)}
          className="size-8 rounded-full"
        />
      );
      action = view.learner.inCart.has(course.id) ? (
        linkButton(routes.cart, "Go to cart")
      ) : (
        <ActionButton
          variant="outline"
          className={cardButton}
          action={(course.price === 0 ? enrolFreeAction : addToCartAction).bind(null, course.id)}
        >
          {label}
        </ActionButton>
      );
    }
    return (
      <OfferCard
        course={course}
        levelLabel={levelLabels[course.level]}
        wishlist={wishlist}
        action={action}
      />
    );
  };

  return (
    <div className="mx-auto max-w-[1340px] px-6 py-8">
      {user && view.learner ? (
        <>
          <WelcomeBanner name={user.name} image={user.image} />
          <ContinueLearning items={view.learner.resume} />
          {view.learner.recommended.length > 0 && (
            <section className="mt-12" aria-labelledby="learn-next">
              <h2 id="learn-next" className="text-3xl font-bold">
                What to learn next
              </h2>
              <h3 className="mt-4 mb-4 text-xl font-bold">Recommended for you</h3>
              <CourseSlider
                label="Recommended for you"
                courses={view.learner.recommended}
                renderCard={renderCard}
              />
            </section>
          )}
        </>
      ) : (
        <Hero featured={view.featured} />
      )}
      <CategoryTabs
        title="Browse courses by subject"
        tabs={view.byCategory.map(({ category, courses }) => ({
          value: category.slug,
          label: category.name,
          content: (
            <>
              <CourseSlider
                label={`${category.name} courses`}
                courses={courses}
                renderCard={renderCard}
              />
              <Link
                href={routes.category(category.slug)}
                className="mt-4 inline-block text-sm font-bold text-primary hover:underline"
              >
                See all {category.name} courses
              </Link>
            </>
          ),
        }))}
      />
      <CourseRow title="Top rated" courses={view.topRated} renderCard={renderCard} />
      <CourseRow title="New courses" courses={view.newest} renderCard={renderCard} />
      <CategoryTiles categories={view.categories} />
    </div>
  );
}
