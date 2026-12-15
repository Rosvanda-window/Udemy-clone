import Link from "next/link";

import { brand } from "@/config/brand";
import { routes } from "@/config/site";
import { hasRole } from "@/lib/roles";
import { getCurrentUser } from "@/lib/session";

export async function SiteFooter() {
  const user = await getCurrentUser();
  // Same rule as the header's Teach link: the dashboard is for instructors only.
  const teachLink = hasRole(user?.roles, "INSTRUCTOR")
    ? { label: "Instructor dashboard", href: routes.instructor }
    : { label: "Become an instructor", href: routes.becomeInstructor };
  const admin = hasRole(user?.roles, "ADMIN");
  const browse = { label: "Browse courses", href: routes.search };
  const profile = { label: "Profile", href: routes.account };
  const columns = admin
    ? [
        { title: "Learn", links: [browse] },
        { title: "Admin", links: [{ label: "Admin dashboard", href: routes.admin }] },
        { title: "Account", links: [profile] },
      ]
    : [
        {
          title: "Learn",
          links: [
            browse,
            { label: "My learning", href: routes.myLearning },
            { label: "Purchase history", href: routes.orders },
          ],
        },
        { title: "Teach", links: [teachLink] },
        { title: "Account", links: [profile, { label: "Cart", href: routes.cart }] },
      ];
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
