
import {
  Activity as ActivityIcon,
  UserRound,
  CheckCircle2,
  Clock,
  PlusCircle,
} from "lucide-react";

import type { Activity } from "@/types/activity";

export default function ActivityTimeline({
  activities,
}: {
  activities: Activity[];
}) {
  if (!activities.length) {
    return (
      <p className="text-center py-8 text-slate-500">
        No activity recorded yet.
      </p>
    );
  }

  return (
    <div className="space-y-5">
      {activities.map((activity) => {
        const action = activity.action.toLowerCase();

        const Icon = action.includes("assign")
          ? UserRound
          : action.includes("approv")
            ? CheckCircle2
            : action.includes("creat")
              ? PlusCircle
              : action.includes("progress")
                ? Clock
                : ActivityIcon;

        return (
          <div
            key={activity.id}
            className="flex items-start gap-4"
          >
            <div className="w-10 h-10 shrink-0
              bg-blue-50 text-blue-600 rounded-full
              flex items-center justify-center">
              <Icon size={19} />
            </div>

            <div className="flex-1 min-w-0
              border-b border-slate-100 pb-4">

              <p className="font-semibold text-sm capitalize">
                {activity.action.replaceAll("_", " ")}
              </p>

              <p className="text-sm text-slate-600
                mt-1 break-words">
                {activity.description}
              </p>

              <div className="flex flex-wrap gap-3
                mt-2 text-xs text-slate-400">

                <span>
                  {activity.user_id
                    ? `User #${activity.user_id}`
                    : "System"}
                </span>

                <span>
                  {new Date(
                    activity.created_at
                  ).toLocaleString()}
                </span>

                {activity.task_id && (
                  <span>Task #{activity.task_id}</span>
                )}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
