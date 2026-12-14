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

/** Daily values over time: money, or a plain count. */
export function SalesChart({
  data,
  label: name,
  money = false,
}: {
  data: Array<{ date: string; value: number }>;
  label: string;
  money?: boolean;
}) {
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
            tickFormatter={(v: number) => (money ? `$${v}` : String(v))}
            allowDecimals={money}
            tickLine={false}
            axisLine={false}
            width={56}
            fontSize={12}
          />
          <Tooltip
            labelFormatter={(label) => day(String(label))}
            formatter={(value) => [money ? formatMoney(Number(value)) : Number(value), name]}
          />
          <Area
            dataKey="value"
            type="linear"
            stroke="#6d28d2"
            strokeWidth={2}
            fill="#6d28d2"
            fillOpacity={0.1}
            activeDot={{ r: 4 }}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
