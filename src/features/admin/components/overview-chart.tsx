"use client";

import {
  Bar,
  CartesianGrid,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { formatMoney } from "@/lib/format";

const day = (iso: string) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });

/** Sales and the platform's share as lines, enrollments as striped columns behind them. */
export function OverviewChart({
  data,
}: {
  data: { date: string; sales: number; platform: number; enrollments: number }[];
}) {
  return (
    <div className="h-64">
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart data={data} margin={{ top: 8, right: 0, bottom: 0, left: 0 }}>
          <defs>
            <pattern id="stripes" width="4" height="4" patternUnits="userSpaceOnUse">
              <rect width="4" height="1.5" fill="var(--input)" />
            </pattern>
          </defs>
          <CartesianGrid vertical={false} stroke="var(--border)" />
          <XAxis
            dataKey="date"
            tickFormatter={day}
            tickLine={false}
            axisLine={false}
            minTickGap={32}
            fontSize={11}
            stroke="var(--muted-foreground)"
          />
          <YAxis yAxisId="money" hide />
          <YAxis yAxisId="count" orientation="right" hide />
          <Tooltip
            contentStyle={{
              background: "var(--popover)",
              border: "1px solid var(--border)",
              borderRadius: 8,
            }}
            labelFormatter={(label) => day(String(label))}
            formatter={(value, name) => [
              name === "Enrollments" ? Number(value) : formatMoney(Number(value)),
              name,
            ]}
          />
          <Bar yAxisId="count" dataKey="enrollments" name="Enrollments" fill="url(#stripes)" />
          <Line
            yAxisId="money"
            dataKey="sales"
            name="Sales"
            type="monotone"
            stroke="var(--primary)"
            strokeWidth={2.5}
            dot={false}
          />
          <Line
            yAxisId="money"
            dataKey="platform"
            name="Platform share"
            type="monotone"
            stroke="var(--foreground)"
            strokeWidth={1.5}
            dot={false}
          />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}
