"use client";

import {
  Area,
  AreaChart,
  CartesianGrid,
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

export function SalesChart({ data }: { data: Array<{ date: string; revenue: number }> }) {
  return (
    <div className="h-72">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 8, right: 16, bottom: 0, left: 8 }}>
          <CartesianGrid vertical={false} stroke="var(--border)" />
          <XAxis
            dataKey="date"
            tickFormatter={day}
            tickLine={false}
            axisLine={false}
            minTickGap={32}
            fontSize={12}
          />
          <YAxis
            tickFormatter={(v: number) => `$${v}`}
            tickLine={false}
            axisLine={false}
            width={56}
            fontSize={12}
          />
          <Tooltip
            labelFormatter={(label) => day(String(label))}
            formatter={(value) => [formatMoney(Number(value)), "Sales"]}
          />
          <Area
            dataKey="revenue"
            type="linear"
            stroke="#c4122f"
            strokeWidth={2}
            fill="#c4122f"
            fillOpacity={0.1}
            activeDot={{ r: 4 }}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
