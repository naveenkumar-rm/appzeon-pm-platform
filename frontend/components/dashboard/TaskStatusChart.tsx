
"use client";

import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";

import type {
  TaskStatusDistribution,
} from "@/types/dashboard";

export default function TaskStatusChart({
  data,
}: {
  data: TaskStatusDistribution;
}) {
  const chartData = [
    {
      name: "Pending",
      value: data.pending,
      color: "#f59e0b",
    },
    {
      name: "In Progress",
      value: data.in_progress,
      color: "#3b82f6",
    },
    {
      name: "In Review",
      value: data.in_review,
      color: "#8b5cf6",
    },
    {
      name: "Completed",
      value: data.completed,
      color: "#22c55e",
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
        Task Status Distribution
      </h2>

      <p className="text-sm text-slate-500 mt-1">
        Overview of task workflow
      </p>

      {total === 0 ? (
        <div className="h-72 flex items-center
          justify-center text-slate-400">
          No tasks available
        </div>
      ) : (
        <div className="h-72 mt-4">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={chartData}
                dataKey="value"
                nameKey="name"
                cx="50%"
                cy="45%"
                innerRadius={55}
                outerRadius={85}
                paddingAngle={3}
              >
                {chartData.map((entry) => (
                  <Cell
                    key={entry.name}
                    fill={entry.color}
                  />
                ))}
              </Pie>

              <Tooltip />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}
