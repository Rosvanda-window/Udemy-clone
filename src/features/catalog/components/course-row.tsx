import type { ReactNode } from "react";

import { Carousel, CarouselItem } from "@/components/ui/carousel";

import type { CourseSummary } from "../types";

/** The page draws the card, because its buttons belong to other features. */
type RenderCard = (course: CourseSummary) => ReactNode;

export function CourseRow({
  title,
  courses,
  renderCard,
}: {
  title: string;
  courses: CourseSummary[];
  renderCard: RenderCard;
}) {
  return (
    <section className="mt-12" aria-label={title}>
      <h2 className="mb-4 text-2xl font-bold">{title}</h2>
      <CourseSlider label={title} courses={courses} renderCard={renderCard} />
    </section>
  );
}

export function CourseSlider({
  label,
  courses,
  renderCard,
}: {
  label: string;
  courses: CourseSummary[];
  renderCard: RenderCard;
}) {
  if (courses.length === 0) return <p className="text-muted-foreground">No courses here yet.</p>;

  return (
    <Carousel label={label}>
      {courses.map((course) => (
        <CarouselItem key={course.id}>{renderCard(course)}</CarouselItem>
      ))}
    </Carousel>
  );
}
