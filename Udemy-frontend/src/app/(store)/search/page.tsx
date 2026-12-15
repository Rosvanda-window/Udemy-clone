import type { Metadata } from "next";

import { SearchResults } from "@/features/catalog";
import { getSearchView } from "@/features/catalog/service";
import { routes } from "@/config/site";
import type { SearchParamsRecord } from "@/lib/table-query";

export const metadata: Metadata = { title: "Search courses" };

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<SearchParamsRecord>;
}) {
  const query = await searchParams;
  const view = await getSearchView(query);

  return <SearchResults {...view} pathname={routes.search} searchParams={query} />;
}
