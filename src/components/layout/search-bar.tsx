import { Search } from "lucide-react";

import { routes } from "@/config/site";

/** Wide search bar: plain GET form to /search?q=… (works without JavaScript). */
export function SearchBar() {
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
        <input
          id="site-search"
          name="q"
          type="search"
          placeholder="Search for anything"
          autoComplete="off"
          className="h-full w-full bg-transparent text-sm outline-none placeholder:text-muted-foreground"
        />
      </div>
    </form>
  );
}
