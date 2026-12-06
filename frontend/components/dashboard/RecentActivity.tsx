
import { Activity as ActivityIcon } from "lucide-react";
import type { Activity } from "@/types/dashboard";

export default function RecentActivity({
  activities,
}: {
  activities: Activity[];
}) {
  return (
    <div className="bg-white rounded-xl border
      border-slate-200 p-5 shadow-sm">

      <h2 className="text-lg font-semibold">
        Recent Activity
      </h2>

      <p className="text-sm text-slate-500 mt-1">
        Latest updates in your workspace
      </p>

      {activities.length === 0 ? (
        <div className="py-12 text-center text-slate-400">
          No recent activity available.
        </div>
      ) : (
        <div className="mt-5 divide-y divide-slate-100">
          {activities.map((activity) => (
            <div
              key={activity.id}
              className="flex items-start gap-4 py-4"
            >
              <div className="w-10 h-10 shrink-0
                rounded-full bg-blue-50 text-blue-600
                flex items-center justify-center">
                <ActivityIcon size={18} />
              </div>

              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold
                  text-slate-800 capitalize">
                  {activity.action.replaceAll("_", " ")}
                </p>

                <p className="text-sm text-slate-500
                  mt-1 break-words">
                  {activity.description}
                </p>

                <p className="text-xs text-slate-400 mt-2">
                  {new Date(
                    activity.created_at
                  ).toLocaleString("en-IN")}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
