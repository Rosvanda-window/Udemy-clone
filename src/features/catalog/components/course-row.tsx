import Link from "next/link";

import { CourseCard } from "@/components/common/course-card";
import { Carousel, CarouselItem } from "@/components/ui/carousel";
import { routes } from "@/config/site";

import type { CourseSummary } from "../types";

export function CourseRow({
  title,
  courses,
  categorySlug,
}: {
  title: string;
  courses: CourseSummary[];
  categorySlug?: string;
}) {
  return (
    <section className="mt-12" aria-label={title}>
      <div className="mb-4 flex items-baseline justify-between">
        <h2 className="text-2xl font-bold">{title}</h2>
        {categorySlug && (
          <Link
            href={routes.category(categorySlug)}
            className="text-sm font-bold text-primary hover:underline"
          >
            See all
          </Link>
        )}
      </div>
      {courses.length === 0 ? (
        <p className="text-muted-foreground">No courses here yet.</p>
      ) : (
        <Carousel label={title}>
          {courses.map((course) => (
            <CarouselItem key={course.id}>
              <CourseCard course={course} />
            </CarouselItem>
          ))}
        </Carousel>
      )}
    </section>
  );
}
