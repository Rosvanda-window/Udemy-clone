import Image from "next/image";
import Link from "next/link";

import { CourseCover } from "@/components/common/course-cover";
import { LinkPending } from "@/components/common/link-pending";
import { HoverLift } from "@/components/common/motion";
import { RatingStars } from "@/components/common/rating-stars";
import { routes } from "@/config/site";
import { formatDuration, formatPrice } from "@/lib/format";
import { cn } from "@/lib/utils";

export interface CourseCardData {
  slug: string;
  title: string;
  instructorName: string;
  price: number;
  rating: number;
  reviewCount: number;
  durationSeconds?: number;
  thumbnailUrl: string | null;
  categorySlug?: string;
  bestseller?: boolean;
}

interface CourseCardProps {
  course: CourseCardData;
  className?: string;
}

/** Course tile used in rows and grids. Server Component; hover lift via the HoverLift helper. */
export function CourseCard({ course, className }: CourseCardProps) {
  return (
    <HoverLift className={cn("h-full", className)}>
      <Link
        href={routes.course(course.slug)}
        className="group flex h-full flex-col gap-2 rounded-md outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
      >
        <div className="relative aspect-video w-full overflow-hidden rounded-md border bg-muted">
          {course.thumbnailUrl ? (
            <Image
              src={course.thumbnailUrl}
              alt=""
              fill
              sizes="300px"
              unoptimized
              className="object-cover"
            />
          ) : (
            <CourseCover slug={course.slug} categorySlug={course.categorySlug} />
          )}
          <LinkPending />
        </div>
        <div className="flex flex-col gap-1">
          <h3 className="line-clamp-2 text-base leading-snug font-bold group-hover:underline">
            {course.title}
          </h3>
          <p className="truncate text-xs text-muted-foreground">{course.instructorName}</p>
          <RatingStars rating={course.rating} reviewCount={course.reviewCount} />
          {course.durationSeconds !== undefined && (
            <p className="text-xs text-muted-foreground">
              {formatDuration(course.durationSeconds)} total
            </p>
          )}
          <div className="flex items-center gap-2">
            <span className="text-base font-bold">{formatPrice(course.price)}</span>
            {course.bestseller && (
              <span className="rounded-sm bg-highlight px-2 py-0.5 text-xs font-semibold">
                Bestseller
              </span>
            )}
          </div>
        </div>
      </Link>
    </HoverLift>
  );
}
