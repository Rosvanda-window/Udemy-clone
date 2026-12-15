import type { Metadata } from "next";
import Link from "next/link";
import { BookOpen, Heart } from "lucide-react";

import { ActionButton } from "@/components/common/action-form";
import { CourseCard } from "@/components/common/course-card";
import { CourseThumbnail } from "@/components/common/course-cover";
import { EmptyState, PageHeader } from "@/components/common/page-parts";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { routes } from "@/config/site";
import { getMyLearningView } from "@/features/learning/service";
import { moveToCartAction, setWishlistAction } from "@/features/wishlist/actions";
import { requireUser } from "@/lib/session";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "My learning" };

export default async function MyLearningPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const user = await requireUser(routes.myLearning);
  const tab = (await searchParams).tab === "wishlist" ? "wishlist" : "courses";
  const { courses, wishlist } = await getMyLearningView(user.id, tab);
  const browse = (
    <Button asChild className="font-bold">
      <Link href={routes.search}>Browse courses</Link>
    </Button>
  );

  return (
    <div className="mx-auto max-w-[1340px] px-6 py-8">
      <PageHeader title="My learning" />
      <nav aria-label="My learning" className="mb-6 flex gap-6 border-b">
        {[
          { id: "courses", label: "All courses", href: routes.myLearning },
          { id: "wishlist", label: "Wishlist", href: routes.wishlist },
        ].map((item) => (
          <Link
            key={item.id}
            href={item.href}
            aria-current={tab === item.id ? "page" : undefined}
            className={cn(
              "-mb-px border-b-2 border-transparent py-3 text-sm font-bold",
              tab === item.id ? "border-primary" : "text-muted-foreground",
            )}
          >
            {item.label}
          </Link>
        ))}
      </nav>

      {tab === "courses" &&
        (courses.length === 0 ? (
          <EmptyState
            icon={BookOpen}
            title="No courses yet"
            text="Courses you buy or enrol in show up here."
          >
            {browse}
          </EmptyState>
        ) : (
          <ul className="grid grid-cols-4 gap-6">
            {courses.map(({ course, percent, completed }) => (
              <li key={course.id}>
                <Link
                  href={routes.learn(course.id)}
                  className="group block space-y-2 rounded-md outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
                >
                  <div className="aspect-video overflow-hidden rounded-md border">
                    <CourseThumbnail course={course} />
                  </div>
                  <h2 className="line-clamp-2 font-bold group-hover:underline">{course.title}</h2>
                  <p className="text-xs text-muted-foreground">{course.instructorName}</p>
                  <Progress value={percent} aria-label={`${percent}% complete`} />
                  <p className="text-xs font-bold">
                    {percent === 0
                      ? "Start course"
                      : completed
                        ? "Completed"
                        : `${percent}% complete`}
                  </p>
                </Link>
              </li>
            ))}
          </ul>
        ))}

      {tab === "wishlist" &&
        (wishlist.length === 0 ? (
          <EmptyState
            icon={Heart}
            title="Your wishlist is empty"
            text="Tap the heart on a course to save it for later."
          >
            {browse}
          </EmptyState>
        ) : (
          <ul className="grid grid-cols-4 gap-6">
            {wishlist.map((course) => (
              <li key={course.id} className="space-y-2">
                <CourseCard course={course} />
                <div className="flex gap-2">
                  {course.price > 0 && (
                    <ActionButton
                      size="sm"
                      pendingLabel="Moving…"
                      action={moveToCartAction.bind(null, course.id)}
                    >
                      Move to cart
                    </ActionButton>
                  )}
                  <ActionButton
                    size="sm"
                    variant="ghost"
                    action={setWishlistAction.bind(null, course.id, false)}
                    undo={setWishlistAction.bind(null, course.id, true)}
                    pendingLabel="Removing…"
                  >
                    Remove
                  </ActionButton>
                </div>
              </li>
            ))}
          </ul>
        ))}
    </div>
  );
}
