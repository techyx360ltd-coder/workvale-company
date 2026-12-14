"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

export function EmploymentDonut({
  data,
}: {
  data: { name: string; value: number; color: string }[];
}) {
  const total = data.reduce((sum, item) => sum + item.value, 0);
  const chartData = total > 0 ? data : [{ name: "None", value: 1, color: "#E6E7EE" }];

  return (
    <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-center sm:justify-center sm:gap-8">
      <div className="relative h-[180px] w-[180px]">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={chartData}
              dataKey="value"
              innerRadius={58}
              outerRadius={78}
              startAngle={90}
              endAngle={-270}
              paddingAngle={2}
              stroke="none"
            >
              {chartData.map((entry) => (
                <Cell key={entry.name} fill={entry.color} />
              ))}
            </Pie>
          </PieChart>
        </ResponsiveContainer>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <p className="text-xs text-muted">Total</p>
          <p className="text-2xl font-bold text-navy">{total.toLocaleString()}</p>
        </div>
      </div>
      <ul className="space-y-2">
        {data.map((item) => (
          <li key={item.name} className="flex items-center gap-2 text-sm">
            <span
              className="h-2.5 w-2.5 rounded-full"
              style={{ backgroundColor: item.color }}
            />
            <span className="font-medium text-navy">{item.name}</span>
            <span className="text-muted">{item.value.toLocaleString()}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function DeploymentBars({
  data,
}: {
  data: { name: string; value: number; color: string }[];
}) {
  const max = Math.max(1, ...data.map((item) => item.value));

  return (
    <div className="space-y-4">
      {data.map((item) => (
        <div key={item.name}>
          <div className="mb-1.5 flex items-center justify-between text-sm">
            <span className="font-medium text-navy">{item.name}</span>
            <span className="text-muted">{item.value.toLocaleString()}</span>
          </div>
          <div className="h-2.5 overflow-hidden rounded-full bg-surface">
            <div
              className="h-full rounded-full transition-all"
              style={{
                width: `${(item.value / max) * 100}%`,
                backgroundColor: item.color,
              }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}

export function RevenueExpenseChart({
  data,
}: {
  data: { month: string; revenue: number; expenses: number }[];
}) {
  return (
    <div className="h-[240px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E6E7EE" />
          <XAxis
            dataKey="month"
            tickLine={false}
            axisLine={false}
            tick={{ fill: "#8C8EA4", fontSize: 12 }}
          />
          <YAxis
            tickLine={false}
            axisLine={false}
            tick={{ fill: "#8C8EA4", fontSize: 12 }}
            tickFormatter={(value) => `₦${value}M`}
          />
          <Tooltip
            contentStyle={{
              borderRadius: 12,
              border: "1px solid #E6E7EE",
              boxShadow: "0 8px 24px rgba(5,28,61,0.08)",
            }}
            formatter={(value) => [`₦${value}M`, undefined]}
          />
          <Legend />
          <Bar dataKey="revenue" name="Revenue" fill="var(--primary)" radius={[6, 6, 0, 0]} />
          <Bar
            dataKey="expenses"
            name="Expenses"
            fill="#051c3d"
            radius={[6, 6, 0, 0]}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
