"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { routes } from "@/config/site";
import { cn } from "@/lib/utils";

import type { MenuCategory } from "./categories-menu";

/**
 * One-click category links under the store header. Hovering (or tabbing to) a name opens
 * a dark strip with that category's popular courses. Scrolls away with the page.
 */
export function CategoryBar({ categories }: { categories: MenuCategory[] }) {
  const pathname = usePathname();
  const [active, setActive] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => () => clearTimeout(timer.current), []);

  if (categories.length === 0) return null;

  // The delay keeps the strip from flashing when the mouse only passes over the bar.
  const show = (slug: string | null) => {
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setActive(slug), 150);
  };
  const close = () => {
    clearTimeout(timer.current);
    setActive(null);
  };
  const open = categories.find((c) => c.slug === active);

  return (
    <nav
      aria-label="Course categories"
      className="relative border-b bg-background shadow-xs"
      onMouseLeave={() => show(null)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) close();
      }}
      onKeyDown={(event) => {
        if (event.key === "Escape") close();
      }}
    >
      <ul className="mx-auto flex max-w-[1340px] justify-between gap-4 px-6">
        {categories.map((category) => {
          const href = routes.category(category.slug);
          const current = pathname === href;
          return (
            <li key={category.slug}>
              <Link
                href={href}
                aria-current={current ? "page" : undefined}
                onMouseEnter={() => show(category.slug)}
                onFocus={() => show(category.slug)}
                onClick={close}
                className={cn(
                  "block border-b-2 border-transparent py-3 text-sm outline-none hover:text-primary focus-visible:ring-[3px] focus-visible:ring-ring/50",
                  active === category.slug && "text-primary",
                  current && "border-primary font-bold",
                )}
              >
                {category.name}
              </Link>
            </li>
          );
        })}
      </ul>
      {open && (
        <div
          className="absolute inset-x-0 top-full z-30 bg-foreground text-background shadow-lg"
          onMouseEnter={() => show(open.slug)}
        >
          <ul className="mx-auto flex max-w-[1340px] items-center justify-center gap-8 px-6">
            {open.courses.slice(0, 4).map((course) => (
              <li key={course.slug} className="min-w-0">
                <Link
                  href={routes.course(course.slug)}
                  onClick={close}
                  className="block truncate py-3.5 text-sm text-background/80 outline-none hover:text-background focus-visible:underline"
                >
                  {course.title}
                </Link>
              </li>
            ))}
            <li className="shrink-0">
              <Link
                href={routes.category(open.slug)}
                onClick={close}
                className="block py-3.5 text-sm font-bold outline-none hover:underline focus-visible:underline"
              >
                All {open.name}
              </Link>
            </li>
          </ul>
        </div>
      )}
    </nav>
  );
}
