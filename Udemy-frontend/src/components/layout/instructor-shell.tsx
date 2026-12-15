"use client";

import type { ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { BarChart3, MonitorPlay } from "lucide-react";

import { brand } from "@/config/brand";
import { routes } from "@/config/site";
import { cn } from "@/lib/utils";

const items = [
  { href: routes.instructor, label: "Courses", Icon: MonitorPlay },
  { href: routes.performance, label: "Dashboard", Icon: BarChart3 },
];

const label = "opacity-0 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100";
const row =
  "flex h-14 items-center gap-4 border-l-4 border-transparent pr-4 pl-4 whitespace-nowrap outline-none focus-visible:bg-background/10";

/** Instructor layout: a dark icon rail that widens over the page on hover, and a top bar. */
export function InstructorShell({
  topRight,
  children,
}: {
  topRight: ReactNode;
  children: ReactNode;
}) {
  const pathname = usePathname();

  return (
    <div className="min-h-screen pl-16">
      <aside className="group fixed inset-y-0 left-0 z-40 w-16 overflow-hidden bg-wine text-white transition-[width] duration-200 focus-within:w-64 hover:w-64">
        <Link href={routes.instructor} aria-label={`${brand.name} instructor home`} className={row}>
          <Image src={brand.logo.src} alt="" width={28} height={28} unoptimized />
          <span className={cn("font-display text-xl font-extrabold", label)}>{brand.name}</span>
        </Link>
        <nav aria-label="Instructor">
          {items.map(({ href, label: text, Icon }) => {
            // The course editor lives under /instructor/courses, so it counts as "Courses".
            const active =
              href === routes.instructor
                ? pathname === href || pathname.startsWith(`${href}/courses`)
                : pathname.startsWith(href);
            return (
              <Link
                key={href}
                href={href}
                aria-current={active ? "page" : undefined}
                className={cn(row, "hover:bg-white/10", active && "border-primary bg-white/10")}
              >
                <Icon className="size-6 shrink-0" aria-hidden />
                <span className={cn("text-base", label)}>{text}</span>
              </Link>
            );
          })}
        </nav>
      </aside>
      <header className="sticky top-0 z-30 flex h-16 items-center justify-end gap-3 border-b bg-background px-8 shadow-xs">
        {topRight}
      </header>
      <main className="mx-auto max-w-[1200px] px-10 py-10">{children}</main>
    </div>
  );
}
