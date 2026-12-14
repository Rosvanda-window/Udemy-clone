import { getHomeView } from "@/features/catalog/service";
import { CategoryTiles, CourseRow, Hero } from "@/features/catalog";

export default async function HomePage() {
  const view = await getHomeView();

  return (
    <div className="mx-auto max-w-[1340px] px-6 py-8">
      <Hero featured={view.featured} />
      <CourseRow title="New courses" courses={view.newest} />
      <CourseRow title="Top rated" courses={view.topRated} />
      <CategoryTiles categories={view.categories} />
      {view.byCategory.map(({ category, courses }) => (
        <CourseRow
          key={category.id}
          title={category.name}
          courses={courses}
          categorySlug={category.slug}
        />
      ))}
    </div>
  );
}
