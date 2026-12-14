"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3,
  BookOpen,
  LayoutDashboard,
  PanelLeftClose,
  PanelLeftOpen,
  Receipt,
  ShieldCheck,
  Tags,
  UserCheck,
  Users,
} from "lucide-react";

import { cn } from "@/lib/utils";

import { Logo } from "./logo";

const icons = {
  courses: BookOpen,
  performance: BarChart3,
  overview: LayoutDashboard,
  applications: UserCheck,
  reviews: ShieldCheck,
  categories: Tags,
  users: Users,
  orders: Receipt,
};

export interface ShellItem {
  href: string;
  label: string;
  icon: keyof typeof icons;
  /** Only highlight on this exact path. */
  exact?: boolean;
}

/** Instructor and admin layout: sidebar on the left, top bar above the page. */
export function DashboardShell({
  items,
  area,
  topRight,
  collapsible,
  children,
}: {
  items: ShellItem[];
  area: string;
  topRight: ReactNode;
  collapsible?: boolean;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(true);
  const Toggle = open ? PanelLeftClose : PanelLeftOpen;

  return (
    <div className="flex min-h-screen">
      <aside
        className={cn(
          "sticky top-0 flex h-screen shrink-0 flex-col border-r bg-secondary transition-[width] duration-200",
          open ? "w-60" : "w-16",
        )}
      >
        <div
          className={cn(
            "flex h-16 items-center overflow-hidden border-b px-4",
            !open && "px-[15px] [&_span]:hidden [&_span]:w-0",
          )}
        >
          <Logo />
        </div>
        <nav aria-label={area} className="flex-1 space-y-1 p-2">
          {items.map((item) => {
            const Icon = icons[item.icon];
            const active = item.exact
              ? pathname === item.href
              : pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                title={open ? undefined : item.label}
                className={cn(
                  "flex h-11 items-center gap-3 rounded-md px-3.5 text-sm font-bold whitespace-nowrap outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50",
                  active ? "bg-primary text-primary-foreground" : "hover:bg-accent",
                )}
              >
                <Icon className="size-5 shrink-0" aria-hidden />
                <span className={cn(!open && "sr-only")}>{item.label}</span>
              </Link>
            );
          })}
        </nav>
        {collapsible && (
          <button
            type="button"
            onClick={() => setOpen(!open)}
            aria-expanded={open}
            aria-label={open ? "Collapse sidebar" : "Expand sidebar"}
            className="m-2 flex h-11 items-center gap-3 rounded-md px-3.5 text-sm outline-none hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring/50"
          >
            <Toggle className="size-5 shrink-0" aria-hidden />
            {open && "Collapse"}
          </button>
        )}
      </aside>
      <div className="min-w-0 flex-1">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b bg-background px-8">
          <p className="font-bold">{area}</p>
          <div className="flex items-center gap-3">{topRight}</div>
        </header>
        <main className="px-8 py-8">{children}</main>
      </div>
    </div>
  );
}
