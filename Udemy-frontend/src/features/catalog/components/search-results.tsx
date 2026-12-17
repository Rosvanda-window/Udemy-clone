import { ViewTransition } from "react";
import Image from "next/image";
import Link from "next/link";
import { ChevronLeft, ChevronRight, SearchX } from "lucide-react";

import { LinkPending } from "@/components/common/link-pending";
import { CourseCover } from "@/components/common/course-cover";
import { Stagger, StaggerItem } from "@/components/common/motion";
import { RatingStars } from "@/components/common/rating-stars";
import { Button } from "@/components/ui/button";
import { routes } from "@/config/site";
import { formatDuration, formatNumber, formatPrice, plural } from "@/lib/format";
import type { SearchParamsRecord } from "@/lib/table-query";
import { cn } from "@/lib/utils";

import { levelLabels } from "../filters";
import type { Category, CourseSearchParams, CourseSummary, PageResult } from "../types";
import { ActiveFilters, SearchFilters, SortMenu } from "./search-filters";

function pageHref(pathname: string, searchParams: SearchParamsRecord, page: number): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(searchParams)) {
    for (const item of [value].flat()) if (item && key !== "page") params.append(key, item);
  }
  if (page > 1) params.set("page", String(page));
  const query = params.toString();
  return query ? `${pathname}?${query}` : pathname;
}

function ResultRow({ course }: { course: CourseSummary }) {
  return (
    <Link
      href={routes.course(course.slug)}
      className="group grid grid-cols-[260px_1fr_90px] gap-4 border-b py-4 outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
    >
      <ViewTransition name={`course-thumb-${course.slug}`} share="morph" default="none">
        <div className="relative aspect-video overflow-hidden rounded-md">
          {course.thumbnailUrl ? (
            <Image
              src={course.thumbnailUrl}
              alt=""
              fill
              sizes="260px"
              unoptimized
              className="object-cover"
            />
          ) : (
            <CourseCover slug={course.slug} categorySlug={course.categorySlug} />
          )}
          <LinkPending />
        </div>
      </ViewTransition>
      <div className="min-w-0 space-y-1">
        <h3 className="text-base leading-snug font-bold group-hover:underline">{course.title}</h3>
        <p className="text-sm">{course.subtitle}</p>
        <p className="text-xs text-muted-foreground">{course.instructorName}</p>
        <RatingStars rating={course.rating} reviewCount={course.reviewCount} />
        <p className="flex gap-3 text-xs text-muted-foreground">
          <span>{formatDuration(course.durationSeconds)} total</span>
          <span>{plural(course.lectureCount, "lecture")}</span>
          <span>{levelLabels[course.level]}</span>
        </p>
        {course.bestseller && (
          <span className="inline-block rounded-sm bg-highlight px-2 py-0.5 text-xs font-semibold">
            Bestseller
          </span>
        )}
      </div>
      <p className="text-right text-base font-bold">{formatPrice(course.price)}</p>
    </Link>
  );
}

interface SearchResultsProps {
  params: CourseSearchParams;
  result: PageResult<CourseSummary>;
  category: Category | null;
  categories: Category[];
  pathname: string;
  searchParams: SearchParamsRecord;
}

export function SearchResults({
  params,
  result,
  category,
  categories,
  pathname,
  searchParams,
}: SearchResultsProps) {
  const count = `${formatNumber(result.total)} ${result.total === 1 ? "result" : "results"}`;
  const title = params.keyword
    ? `${count} for “${params.keyword}”`
    : category
      ? `${category.name} courses`
      : "All courses";
  const pages = Array.from({ length: result.totalPages }, (_, i) => i + 1);

  return (
    <div className="mx-auto max-w-[1340px] px-6 py-8">
      <h1 className="text-3xl font-bold">{title}</h1>
      <div className="mt-6 grid grid-cols-[250px_1fr] gap-8">
        <SearchFilters params={params} categories={pathname === routes.search ? categories : []} />
        <div>
          <div className="flex items-center justify-between border-b pb-4">
            <SortMenu value={params.sort} />
            <p className="text-sm font-bold text-muted-foreground">{count}</p>
          </div>
          <ActiveFilters
            params={params}
            categories={pathname === routes.search ? categories : []}
          />

          {result.items.length === 0 ? (
            <div className="flex flex-col items-center gap-3 py-20 text-center">
              <SearchX className="size-10 text-muted-foreground" aria-hidden />
              <h2 className="text-xl font-bold">No courses match</h2>
              <p className="text-muted-foreground">Try another word, or remove a filter.</p>
              <Button asChild variant="outline" className="font-bold">
                <Link href={routes.search}>Show all courses</Link>
              </Button>
            </div>
          ) : (
            <Stagger key={JSON.stringify(searchParams)}>
              {result.items.map((course, index) => (
                <StaggerItem key={course.id} index={index}>
                  <ResultRow course={course} />
                </StaggerItem>
              ))}
            </Stagger>
          )}

          {result.totalPages > 1 && (
            <nav aria-label="Pagination" className="mt-8 flex justify-center gap-1">
              <PageLink
                disabled={result.page === 1}
                label="Previous page"
                href={pageHref(pathname, searchParams, result.page - 1)}
              >
                <ChevronLeft className="size-4" aria-hidden />
              </PageLink>
              {pages.map((page) => (
                <PageLink
                  key={page}
                  current={page === result.page}
                  label={`Page ${page}`}
                  href={pageHref(pathname, searchParams, page)}
                >
                  {page}
                </PageLink>
              ))}
              <PageLink
                disabled={result.page === result.totalPages}
                label="Next page"
                href={pageHref(pathname, searchParams, result.page + 1)}
              >
                <ChevronRight className="size-4" aria-hidden />
              </PageLink>
            </nav>
          )}
        </div>
      </div>
    </div>
  );
}

function PageLink({
  href,
  label,
  current,
  disabled,
  children,
}: {
  href: string;
  label: string;
  current?: boolean;
  disabled?: boolean;
  children: React.ReactNode;
}) {
  const className = cn(
    "flex size-10 items-center justify-center rounded-full border text-sm font-bold",
    current ? "border-foreground bg-foreground text-background" : "hover:bg-accent",
    disabled && "pointer-events-none opacity-40",
  );
  return disabled ? (
    <span aria-hidden className={className}>
      {children}
    </span>
  ) : (
    <Link
      href={href}
      aria-label={label}
      aria-current={current ? "page" : undefined}
      className={className}
    >
      {children}
    </Link>
  );
}
