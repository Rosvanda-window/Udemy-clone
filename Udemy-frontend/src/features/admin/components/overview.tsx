import type { ReactNode } from "react";
import Link from "next/link";
import { BarChart3, CircleCheck, Columns3, Inbox } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { formatMoney, formatNumber } from "@/lib/format";
import { cn } from "@/lib/utils";

import { overviewRanges, type OverviewView } from "../service";
import { OverviewChart } from "./lazy-overview-chart";

const panel = "rounded-2xl border bg-card p-5";

function PanelTitle({ icon: Icon, children }: { icon: typeof Inbox; children: ReactNode }) {
  return (
    <h2 className="flex items-center gap-2 text-sm font-bold">
      <Icon className="size-4 text-primary" aria-hidden />
      {children}
    </h2>
  );
}

function Kpis({ view }: { view: OverviewView }) {
  const items = [
    { label: "Users", value: formatNumber(view.users), note: `${view.instructors} instructors` },
    {
      label: "Published courses",
      value: formatNumber(view.statuses.find((s) => s.status === "PUBLISHED")!.count),
      note: `${view.statuses.find((s) => s.status === "IN_REVIEW")!.count} in review`,
    },
    {
      label: "Enrollments",
      value: formatNumber(view.enrollments),
      note: `+${view.recentEnrollments} in ${view.range} days`,
    },
    {
      label: "Paid orders",
      value: formatNumber(view.paidOrders),
      note: `${view.pendingOrders} pending`,
    },
    {
      label: "Platform revenue",
      value: formatMoney(view.platformRevenue),
      note: `of ${formatMoney(view.totalSales)} sales`,
    },
  ];
  return (
    <dl className="grid grid-cols-5 divide-x border-y py-4">
      {items.map((item) => (
        <div key={item.label} className="px-5 first:pl-0">
          <dt className="text-[11px] font-bold tracking-widest text-muted-foreground uppercase">
            {item.label}
          </dt>
          <dd className="mt-1 flex items-baseline gap-2">
            <span className="text-3xl font-bold">{item.value}</span>
            <span className="rounded-md bg-muted px-1.5 py-0.5 text-xs text-primary">
              {item.note}
            </span>
          </dd>
        </div>
      ))}
    </dl>
  );
}

const TICKS = 41;

function Gauge({ view }: { view: OverviewView }) {
  const percent = view.totalOrders ? Math.round((view.paidOrders / view.totalOrders) * 100) : 0;
  return (
    <section className={panel}>
      <PanelTitle icon={CircleCheck}>Orders paid</PanelTitle>
      <div className="mt-4 flex items-center gap-4">
        <div className="flex-1">
          <svg viewBox="0 0 200 110" className="w-full" aria-hidden>
            {Array.from({ length: TICKS }, (_, i) => {
              const angle = -90 + (i * 180) / (TICKS - 1);
              return (
                <line
                  key={i}
                  x1="100"
                  x2="100"
                  y1="8"
                  y2="30"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  stroke={(i / (TICKS - 1)) * 100 < percent ? "var(--primary)" : "var(--input)"}
                  transform={`rotate(${angle} 100 100)`}
                />
              );
            })}
            <text
              x="100"
              y="98"
              textAnchor="middle"
              fontSize="34"
              fontWeight="700"
              fill="currentColor"
            >
              {view.totalOrders ? `${percent}%` : "—"}
            </text>
          </svg>
          <p className="mt-2 text-center text-xs text-muted-foreground">
            {view.paidOrders} of {view.totalOrders} orders
          </p>
        </div>
        <div className="w-36 shrink-0 rounded-xl border bg-muted p-3 text-xs">
          <p className="text-muted-foreground">Waiting for payment</p>
          <p className="mt-1 text-2xl font-bold text-rating">{view.pendingOrders}</p>
          <p className="mt-2 text-muted-foreground">Cancelled</p>
          <p className="text-2xl font-bold">{view.cancelledOrders}</p>
          <Link href="/admin/orders" className="mt-2 inline-block font-bold text-primary">
            View orders
          </Link>
        </div>
      </div>
    </section>
  );
}

const SEGMENTS = 14;
const statusLabels = {
  DRAFT: "Draft",
  IN_REVIEW: "Review",
  PUBLISHED: "Live",
  REJECTED: "Rejected",
  UNPUBLISHED: "Hidden",
};

function Pipeline({ view }: { view: OverviewView }) {
  const most = Math.max(1, ...view.statuses.map((s) => s.count));
  return (
    <section className={panel}>
      <PanelTitle icon={Columns3}>Course pipeline</PanelTitle>
      <ul className="mt-4 flex items-end justify-between gap-3">
        {view.statuses.map(({ status, count }) => {
          const filled = Math.ceil((count / most) * SEGMENTS);
          return (
            <li key={status} className="flex flex-1 flex-col items-center gap-1">
              <div className="flex w-full flex-col-reverse gap-[3px]" aria-hidden>
                {Array.from({ length: SEGMENTS }, (_, i) => (
                  <span
                    key={i}
                    className={cn("h-1.5 rounded-full", i < filled ? "bg-primary" : "bg-muted")}
                  />
                ))}
              </div>
              <span className="mt-1 text-lg font-bold">{count}</span>
              <span className="text-[11px] text-muted-foreground uppercase">
                {statusLabels[status]}
              </span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function Queue({ view }: { view: OverviewView }) {
  const tabs = [
    { value: "all", label: "All", rows: view.queue },
    {
      value: "application",
      label: "Applications",
      rows: view.queue.filter((q) => q.kind === "application"),
    },
    { value: "course", label: "Courses", rows: view.queue.filter((q) => q.kind === "course") },
  ];
  return (
    <section className={panel}>
      <PanelTitle icon={Inbox}>Needs attention</PanelTitle>
      <Tabs defaultValue="all">
        <TabsList aria-label="Needs attention">
          {tabs.map((tab) => (
            <TabsTrigger key={tab.value} value={tab.value}>
              {tab.label} ({tab.rows.length})
            </TabsTrigger>
          ))}
        </TabsList>
        {tabs.map((tab) => (
          <TabsContent key={tab.value} value={tab.value}>
            {tab.rows.length === 0 ? (
              <p className="py-8 text-center text-sm text-muted-foreground">Nothing waiting.</p>
            ) : (
              <ul className="divide-y">
                {tab.rows.slice(0, 5).map((row) => (
                  <li key={row.id}>
                    <Link
                      href={row.href}
                      className="grid grid-cols-[1fr_1.4fr_auto_auto] items-center gap-4 rounded-md py-3 text-sm outline-none hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring/50"
                    >
                      <span className="truncate font-bold">{row.name}</span>
                      <span className="truncate text-muted-foreground">{row.detail}</span>
                      <span className="rounded-full border px-2 py-0.5 text-xs">
                        {row.kind === "course" ? "Course review" : "Application"}
                      </span>
                      <span className="w-12 text-right font-bold">{row.days}d</span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </TabsContent>
        ))}
      </Tabs>
    </section>
  );
}

function ReviewCard({ view }: { view: OverviewView }) {
  const [oldest] = view.queue;
  return (
    <section
      className={cn(panel, "flex flex-col items-center text-center")}
      style={{
        background: "radial-gradient(circle at 50% 0%, var(--accent) 0%, var(--card) 65%)",
      }}
    >
      <div
        aria-hidden
        className="size-16 rounded-full shadow-lg"
        style={{ background: "radial-gradient(circle, var(--card) 35%, var(--primary) 100%)" }}
      />
      <h2 className="mt-4 text-sm font-bold">Review queue</h2>
      <p className="mt-2 text-lg leading-snug">
        {oldest
          ? `${view.queue.length} ${view.queue.length === 1 ? "item is" : "items are"} waiting. The oldest has waited ${oldest.days} ${oldest.days === 1 ? "day" : "days"}.`
          : "You're all caught up. Nothing is waiting for review."}
      </p>
      {oldest && (
        <Button asChild className="mt-auto w-full font-bold">
          <Link href={oldest.href}>Review now</Link>
        </Button>
      )}
    </section>
  );
}

export function AdminOverview({ view, name }: { view: OverviewView; name: string }) {
  return (
    <div className="space-y-4">
      <div className="flex items-end justify-between">
        <div>
          <h1 className="text-3xl font-bold">Overview</h1>
          <p className="text-sm text-muted-foreground">
            Welcome back, {name}. {view.queue.length}{" "}
            {view.queue.length === 1 ? "item needs" : "items need"} attention.
          </p>
        </div>
        <nav aria-label="Date range" className="flex rounded-lg border bg-card p-1">
          {overviewRanges.map((range) => (
            <Link
              key={range}
              href={`/admin?range=${range}`}
              aria-current={range === view.range ? "page" : undefined}
              className={cn(
                "rounded-md px-3 py-1.5 text-xs font-bold",
                range === view.range
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              {range} days
            </Link>
          ))}
        </nav>
      </div>

      <Kpis view={view} />

      <div className="grid grid-cols-[2fr_1fr] gap-4">
        <section className={panel}>
          <PanelTitle icon={BarChart3}>Sales vs platform share</PanelTitle>
          <dl className="my-4 flex gap-10">
            {[
              ["Sales", view.recent.sales, "text-foreground"],
              ["Instructor earnings", view.recent.earnings, "text-foreground"],
              ["Platform share", view.recent.platform, "text-primary"],
            ].map(([label, value, tone]) => (
              <div key={label}>
                <dt className="text-[11px] tracking-widest text-muted-foreground uppercase">
                  {label}
                </dt>
                <dd className={cn("text-xl font-bold", String(tone))}>
                  {formatMoney(Number(value))}
                </dd>
              </div>
            ))}
          </dl>
          <OverviewChart data={view.daily} />
        </section>
        <Gauge view={view} />
      </div>

      <div className="grid grid-cols-[1fr_1.5fr_0.9fr] gap-4">
        <Pipeline view={view} />
        <Queue view={view} />
        <ReviewCard view={view} />
      </div>
    </div>
  );
}
