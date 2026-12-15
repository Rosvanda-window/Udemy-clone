"use client";

import { Suspense } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { Search } from "lucide-react";

import { routes } from "@/config/site";

function SearchForm({ query }: { query: string }) {
  return (
    <form action={routes.search} method="get" role="search" className="min-w-0 flex-1">
      <label htmlFor="site-search" className="sr-only">
        Search for courses
      </label>
      <div className="flex h-12 items-center gap-2 rounded-full border border-foreground bg-secondary px-4 focus-within:ring-[3px] focus-within:ring-ring/50">
        <button
          type="submit"
          aria-label="Search"
          className="text-muted-foreground hover:text-foreground"
        >
          <Search className="size-5" aria-hidden />
        </button>
        {/* key: a new search from another page resets the box to the new query. */}
        <input
          key={query}
          id="site-search"
          name="q"
          type="search"
          defaultValue={query}
          placeholder="Search for anything"
          autoComplete="off"
          className="h-full w-full bg-transparent text-sm outline-none placeholder:text-muted-foreground"
        />
      </div>
    </form>
  );
}

/** Reads the current query so the box still shows it on the results page. */
function CurrentQuerySearch() {
  const pathname = usePathname();
  const params = useSearchParams();
  return <SearchForm query={pathname === routes.search ? (params.get("q") ?? "") : ""} />;
}

/** Wide search bar: plain GET form to /search?q=… (works without JavaScript). */
export function SearchBar() {
  return (
    <Suspense fallback={<SearchForm query="" />}>
      <CurrentQuerySearch />
    </Suspense>
  );
}
