import Link from "next/link";

import { CourseCover } from "@/components/common/course-cover";
import { routes } from "@/config/site";
import { plural } from "@/lib/format";

import type { Category } from "../types";

export function CategoryTiles({
  categories,
}: {
  categories: Array<Category & { courseCount: number }>;
}) {
  return (
    <section className="mt-14" aria-labelledby="categories-heading">
      <h2 id="categories-heading" className="mb-4 text-2xl font-bold">
        Explore by category
      </h2>
      <ul className="grid grid-cols-4 gap-4">
        {categories.map((category) => (
          <li key={category.id}>
            <Link
              href={routes.category(category.slug)}
              className="flex items-center gap-4 rounded-lg border p-3 transition-colors outline-none hover:border-primary focus-visible:ring-[3px] focus-visible:ring-ring/50"
            >
              <span className="size-16 shrink-0 overflow-hidden rounded-md">
                <CourseCover slug={category.slug} categorySlug={category.slug} />
              </span>
              <span>
                <span className="block font-bold">{category.name}</span>
                <span className="text-sm text-muted-foreground">
                  {plural(category.courseCount, "course")}
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
