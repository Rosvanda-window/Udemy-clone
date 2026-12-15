import type { Metadata } from "next";
import Link from "next/link";
import { BookOpen, Search } from "lucide-react";

import { ActionButton } from "@/components/common/action-form";
import { CourseThumbnail } from "@/components/common/course-cover";
import { EmptyState, PageHeader, StatusBadge } from "@/components/common/page-parts";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { routes } from "@/config/site";
import { setPublishedAction } from "@/features/instructor-studio/actions";
import { getTaughtCourses } from "@/features/instructor-studio/api";
import { formatDate, formatNumber, formatPrice, formatRating } from "@/lib/format";
import { requireRole } from "@/lib/session";

export const metadata: Metadata = { title: "Your courses" };

const sorts = {
  newest: { label: "Newest", compare: "updatedAt" },
  oldest: { label: "Oldest", compare: "updatedAt" },
  title: { label: "A–Z", compare: "title" },
} as const;

export default async function InstructorCoursesPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; sort?: string }>;
}) {
  const user = await requireRole("INSTRUCTOR", routes.instructor);
  const params = await searchParams;
  const keyword = typeof params.q === "string" ? params.q.trim() : "";
  const sort = params.sort === "oldest" || params.sort === "title" ? params.sort : "newest";
  const all = await getTaughtCourses(user.id);
  const courses = all
    .filter((c) => c.title.toLowerCase().includes(keyword.toLowerCase()))
    .sort((a, b) => {
      const key = sorts[sort].compare;
      const order = a[key].localeCompare(b[key]);
      return sort === "newest" ? -order : order;
    });
  const newCourse = (
    <Button asChild className="h-12 px-5 font-bold">
      <Link href={routes.studioNewCourse}>New course</Link>
    </Button>
  );

  if (all.length === 0) {
    return (
      <>
        <PageHeader title="Courses" />
        <EmptyState
          icon={BookOpen}
          title="Create your first course"
          text="Add a title, build the curriculum, then send it for review."
        >
          {newCourse}
        </EmptyState>
      </>
    );
  }

  return (
    <>
      <PageHeader title="Courses" />
      <div className="mb-8 flex items-center justify-between gap-4">
        <form role="search" action={routes.instructor} className="flex gap-3">
          <div className="flex">
            <Input
              name="q"
              defaultValue={keyword}
              placeholder="Search your courses"
              aria-label="Search your courses"
              className="h-12 w-72 rounded-r-none"
            />
            <Button type="submit" aria-label="Search" className="size-12 rounded-l-none">
              <Search className="size-4" aria-hidden />
            </Button>
          </div>
          <select
            name="sort"
            defaultValue={sort}
            aria-label="Sort by"
            className="h-12 rounded-md border border-input bg-background px-3 text-sm font-bold"
          >
            {Object.entries(sorts).map(([value, { label }]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
          <Button type="submit" variant="outline" className="h-12 font-bold">
            Apply
          </Button>
        </form>
        {newCourse}
      </div>

      {courses.length === 0 ? (
        <p className="text-muted-foreground">No courses match “{keyword}”.</p>
      ) : (
        <ul className="space-y-4">
          {courses.map((course) => (
            <li key={course.id} className="flex border bg-background">
              <div className="size-32 shrink-0">
                <CourseThumbnail course={course} />
              </div>
              <div className="group relative flex min-w-0 flex-1 items-center">
                <div className="flex h-full w-80 shrink-0 flex-col justify-between p-4">
                  <p className="line-clamp-2 font-bold">{course.title}</p>
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <StatusBadge status={course.status} />
                    {formatPrice(course.price)}
                  </div>
                </div>
                <dl className="grid flex-1 grid-cols-3 gap-4 px-4 text-sm">
                  {[
                    ["Students", formatNumber(course.studentCount)],
                    ["Rating", course.reviewCount ? formatRating(course.rating) : "No ratings"],
                    ["Updated", formatDate(course.updatedAt)],
                  ].map(([term, value]) => (
                    <div key={term}>
                      <dt className="text-xs text-muted-foreground">{term}</dt>
                      <dd className="font-bold">{value}</dd>
                    </div>
                  ))}
                </dl>
                <Link
                  href={routes.studioCourse(course.id)}
                  className="absolute inset-0 flex items-center justify-center bg-background/95 text-lg font-bold text-primary opacity-0 outline-none group-hover:opacity-100 focus-visible:opacity-100"
                >
                  Edit / manage course
                  <span className="sr-only">: {course.title}</span>
                </Link>
              </div>
              <div className="flex w-32 shrink-0 items-center justify-center">
                {course.status === "PUBLISHED" && (
                  <ActionButton
                    size="sm"
                    variant="ghost"
                    action={setPublishedAction.bind(null, course.id, false)}
                    undo={setPublishedAction.bind(null, course.id, true)}
                    pendingLabel="Unpublishing…"
                  >
                    Unpublish
                  </ActionButton>
                )}
                {course.status === "UNPUBLISHED" && (
                  <ActionButton
                    size="sm"
                    variant="ghost"
                    action={setPublishedAction.bind(null, course.id, true)}
                    undo={setPublishedAction.bind(null, course.id, false)}
                    pendingLabel="Publishing…"
                  >
                    Publish
                  </ActionButton>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
