import type { ReactNode } from "react";
import Link from "next/link";
import { Check, Star } from "lucide-react";

import type { CourseCardData } from "@/components/common/course-card";
import { CourseThumbnail } from "@/components/common/course-cover";
import { HoverPreview } from "@/components/common/hover-preview";
import { routes } from "@/config/site";
import { formatDate, formatDuration, formatPrice, formatRating } from "@/lib/format";

const chip = "rounded-sm border px-2 py-0.5 text-xs text-muted-foreground";

/**
 * Bordered course tile with its own buttons. The title link covers the whole card;
 * `wishlist` and `action` sit above it so they stay clickable.
 * Resting the mouse on the card shows more about the course.
 */
export function OfferCard({
  course,
  levelLabel,
  wishlist,
  action,
}: {
  course: CourseCardData & {
    subtitle: string;
    updatedAt: string;
    whatYouWillLearn?: string[];
  };
  levelLabel: string;
  wishlist: ReactNode;
  action: ReactNode;
}) {
  const preview = (
    <div className="text-sm">
      <p className="text-lg leading-snug font-bold">{course.title}</p>
      <p className="mt-2 text-xs font-semibold text-primary">
        Updated {formatDate(course.updatedAt)}
      </p>
      <p className="mt-1 text-xs text-muted-foreground">
        {course.durationSeconds !== undefined &&
          `${formatDuration(course.durationSeconds)} total • `}
        {levelLabel}
      </p>
      <p className="mt-3">{course.subtitle}</p>
      <ul className="mt-3 space-y-2">
        {course.whatYouWillLearn?.slice(0, 3).map((point) => (
          <li key={point} className="flex gap-3">
            <Check className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden />
            {point}
          </li>
        ))}
      </ul>
      <div className="mt-4 flex items-center gap-2 *:first:flex-1 [&>:first-child>*]:w-full">
        <div>{action}</div>
        {wishlist}
      </div>
    </div>
  );

  const card = (
    <article className="group relative flex h-full flex-col rounded-2xl border bg-background p-4 transition-shadow hover:shadow-md">
      <div className="relative aspect-video overflow-hidden rounded-lg bg-muted">
        <CourseThumbnail course={course} />
        <div className="absolute inset-0 bg-black/0 transition-colors group-hover:bg-black/15" />
      </div>
      {wishlist && <div className="absolute top-6 right-6 z-10">{wishlist}</div>}
      <h3 className="mt-4 line-clamp-3 leading-snug font-bold">
        <Link
          href={routes.course(course.slug)}
          className="outline-none after:absolute after:inset-0 after:rounded-2xl focus-visible:after:ring-[3px] focus-visible:after:ring-ring/50"
        >
          {course.title}
        </Link>
      </h3>
      <p className="mt-1 truncate text-xs text-muted-foreground">{course.instructorName}</p>
      <div className="mt-auto flex flex-wrap gap-1.5 pt-4">
        {course.bestseller && (
          <span className="rounded-sm bg-highlight px-2 py-0.5 text-xs font-bold">Bestseller</span>
        )}
        {course.reviewCount > 0 ? (
          <>
            <span className={`${chip} flex items-center gap-1`}>
              <Star className="size-3 fill-current text-rating" aria-hidden />
              <span className="sr-only">Rating</span>
              {formatRating(course.rating)}
            </span>
            <span className={chip}>{course.reviewCount.toLocaleString("en-US")} ratings</span>
          </>
        ) : (
          <span className={chip}>No ratings yet</span>
        )}
      </div>
      <div className="mt-4 flex items-center justify-between gap-2">
        <span className="font-bold">{formatPrice(course.price)}</span>
        <div className="relative z-10">{action}</div>
      </div>
    </article>
  );

  return <HoverPreview preview={preview}>{card}</HoverPreview>;
}
