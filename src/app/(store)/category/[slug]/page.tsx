import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { routes } from "@/config/site";
import { SearchResults } from "@/features/catalog";
import { getSearchView } from "@/features/catalog/service";
import type { SearchParamsRecord } from "@/lib/table-query";

interface Props {
  params: Promise<{ slug: string }>;
  searchParams: Promise<SearchParamsRecord>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const { category } = await getSearchView({}, slug);
  return { title: category ? `${category.name} courses` : "Category not found" };
}

export default async function CategoryPage({ params, searchParams }: Props) {
  const [{ slug }, query] = await Promise.all([params, searchParams]);
  const view = await getSearchView(query, slug);
  if (!view.category) notFound();

  return <SearchResults {...view} pathname={routes.category(slug)} searchParams={query} />;
}
