import Link from "next/link";

import { brand } from "@/config/brand";
import { routes } from "@/config/site";

const columns: Array<{ title: string; links: Array<{ label: string; href: string }> }> = [
  {
    title: "Learn",
    links: [
      { label: "Browse courses", href: routes.search },
      { label: "My learning", href: routes.myLearning },
      { label: "Purchase history", href: routes.orders },
    ],
  },
  {
    title: "Teach",
    links: [
      { label: "Become an instructor", href: routes.becomeInstructor },
      { label: "Instructor dashboard", href: routes.instructor },
    ],
  },
  {
    title: "Account",
    links: [
      { label: "Profile", href: routes.account },
      { label: "Cart", href: routes.cart },
    ],
  },
];

export function SiteFooter() {
  const year = new Date().getFullYear();

  return (
    <footer className="mt-20 bg-wine text-white">
      <div className="mx-auto grid max-w-[1340px] grid-cols-4 gap-8 px-6 py-12">
        <div>
          <p className="font-display text-2xl font-extrabold">{brand.name}</p>
          <p className="mt-2 text-sm text-white/70">{brand.tagline}</p>
        </div>
        {columns.map((column) => (
          <nav key={column.title} aria-label={column.title}>
            <p className="mb-3 text-sm font-bold">{column.title}</p>
            <ul className="space-y-2">
              {column.links.map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className="text-sm text-white/80 hover:underline">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>
      <div className="border-t border-white/20">
        <p className="mx-auto max-w-[1340px] px-6 py-4 text-xs text-white/70">
          © {year} {brand.name}. Local development build.
        </p>
      </div>
    </footer>
  );
}
