"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Moon,
  Receipt,
  Search,
  ShieldCheck,
  Sun,
  Tags,
  UserCheck,
  Users,
} from "lucide-react";

import { cn } from "@/lib/utils";

import { Logo } from "./logo";

const icons = {
  overview: LayoutDashboard,
  applications: UserCheck,
  reviews: ShieldCheck,
  categories: Tags,
  users: Users,
  orders: Receipt,
};

export interface ShellGroup {
  title: string;
  items: {
    href: string;
    label: string;
    icon: keyof typeof icons;
    /** Waiting items, shown beside the label. */
    count?: number;
    /** Only highlight on this exact path. */
    exact?: boolean;
  }[];
}

/** Admin layout: sidebar on the left, search and account in the top bar. */
export function DashboardShell({
  groups,
  area,
  topRight,
  sidebarFooter,
  search,
  initialDark,
  children,
}: {
  groups: ShellGroup[];
  area: string;
  topRight: ReactNode;
  sidebarFooter?: ReactNode;
  search: { action: string; placeholder: string };
  /** From the theme cookie, so the server draws the right theme first. */
  initialDark: boolean;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const [dark, setDark] = useState(initialDark);
  const ThemeIcon = dark ? Sun : Moon;

  const toggleTheme = () => {
    document.cookie = `admin-theme=${dark ? "light" : "dark"}; path=/admin; max-age=31536000; samesite=lax`;
    setDark(!dark);
  };

  return (
    <div className={cn("admin-theme flex min-h-screen bg-background", dark && "admin-dark")}>
      <aside className="sticky top-0 flex h-screen w-60 shrink-0 flex-col border-r bg-secondary">
        <div className="flex h-16 items-center border-b px-4">
          <Logo />
        </div>
        <nav aria-label={area} className="flex-1 space-y-5 overflow-y-auto p-3">
          {groups.map((group) => (
            <div key={group.title}>
              <p className="mb-1 px-3 text-[11px] font-bold tracking-widest text-muted-foreground uppercase">
                {group.title}
              </p>
              {group.items.map((item) => {
                const Icon = icons[item.icon];
                const active = item.exact
                  ? pathname === item.href
                  : pathname === item.href || pathname.startsWith(`${item.href}/`);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "flex h-10 items-center gap-3 rounded-lg px-3 text-sm outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50",
                      active ? "bg-accent font-bold" : "text-muted-foreground hover:bg-accent",
                    )}
                  >
                    <Icon className={cn("size-4 shrink-0", active && "text-primary")} aria-hidden />
                    <span className="flex-1 truncate">{item.label}</span>
                    {Boolean(item.count) && (
                      <span className="rounded-full bg-highlight px-2 text-xs font-bold">
                        {item.count}
                      </span>
                    )}
                  </Link>
                );
              })}
            </div>
          ))}
        </nav>
        {sidebarFooter && <div className="border-t p-4">{sidebarFooter}</div>}
      </aside>
      <div className="min-w-0 flex-1">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b bg-background px-6">
          <form role="search" action={search.action} className="relative">
            <Search
              className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden
            />
            <input
              name="q"
              placeholder={search.placeholder}
              aria-label={search.placeholder}
              className="h-10 w-96 rounded-lg border bg-card pr-3 pl-9 text-sm outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
            />
          </form>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={toggleTheme}
              aria-pressed={dark}
              aria-label="Dark mode"
              title={dark ? "Switch to light mode" : "Switch to dark mode"}
              className="flex size-10 items-center justify-center rounded-full outline-none hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring/50"
            >
              <ThemeIcon className="size-5" aria-hidden />
            </button>
            {topRight}
          </div>
        </header>
        <main className="px-6 py-6">{children}</main>
      </div>
    </div>
  );
}
