
"use client";

import {
  BarChart,
  Bar,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";

import type {
  TaskPriorityDistribution,
} from "@/types/dashboard";

export default function TaskPriorityChart({
  data,
}: {
  data: TaskPriorityDistribution;
}) {
  const chartData = [
    {
      name: "Low",
      value: data.low,
      color: "#94a3b8",
    },
    {
      name: "Medium",
      value: data.medium,
      color: "#3b82f6",
    },
    {
      name: "High",
      value: data.high,
      color: "#f59e0b",
    },
    {
      name: "Critical",
      value: data.critical,
      color: "#ef4444",
    },
  ];

  const total = chartData.reduce(
    (sum, item) => sum + item.value,
    0
  );

  return (
    <div className="min-w-0 bg-white rounded-xl
      border border-slate-200 p-5 shadow-sm">

      <h2 className="text-lg font-semibold">
        Task Priority Distribution
      </h2>

      <p className="text-sm text-slate-500 mt-1">
        Tasks grouped by priority level
      </p>

      {total === 0 ? (
        <div className="h-72 flex items-center
          justify-center text-slate-400">
          No tasks available
        </div>
      ) : (
        <div className="h-72 mt-4">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData}>
              <CartesianGrid
                strokeDasharray="3 3"
                vertical={false}
                stroke="#e2e8f0"
              />

              <XAxis
                dataKey="name"
                tick={{ fontSize: 12 }}
              />

              <YAxis
                allowDecimals={false}
                width={30}
              />

              <Tooltip />

              <Bar
                dataKey="value"
                name="Tasks"
                radius={[6, 6, 0, 0]}
                maxBarSize={55}
              >
                {chartData.map((entry) => (
                  <Cell
                    key={entry.name}
                    fill={entry.color}
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}
