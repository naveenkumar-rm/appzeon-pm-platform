
"use client";

import {
  useEffect,
  useState,
  useCallback,
} from "react";

import {
  History,
  Loader2,
  RefreshCw,
} from "lucide-react";

import { activityService } from "@/services/activity.service";
import { getApiError } from "@/utils/api-error";

import ActivityTimeline from "@/components/activity/ActivityTimeline";
import Pagination from "@/components/ui/Pagination";

import type {
  ActivityListResponse,
} from "@/types/activity";

export default function TaskActivity({
  taskId,
  refreshKey,
}: {
  taskId: number;
  refreshKey?: string;
}) {
  const [data, setData] =
    useState<ActivityListResponse | null>(null);

  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadActivity = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response =
        await activityService.getTaskActivities(
          taskId,
          page,
          10
        );

      setData(response);
    } catch (err) {
      setError(getApiError(err));
    } finally {
      setLoading(false);
    }
  }, [taskId, page]);


useEffect(() => {
  let cancelled = false;

  activityService.getTaskActivities(
    taskId,
    page,
    10
  )
    .then((response) => {
      if (!cancelled) {
        setData(response);
        setError("");
      }
    })
    .catch((err) => {
      if (!cancelled) {
        setError(getApiError(err));
      }
    })
    .finally(() => {
      if (!cancelled) {
        setLoading(false);
      }
    });

  return () => {
    cancelled = true;
  };
}, [taskId, page, refreshKey]);

  return (
    <section className="bg-white border border-slate-200
      rounded-xl p-5 shadow-sm space-y-5">

      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <History className="text-blue-600" />

          <h2 className="text-lg font-semibold">
            Activity History
          </h2>
        </div>

        <button
          onClick={loadActivity}
          aria-label="Refresh activity"
          className="p-2 rounded-lg hover:bg-slate-100"
        >
          <RefreshCw size={17} />
        </button>
      </div>

      {loading ? (
        <div className="py-8 flex justify-center">
          <Loader2 className="animate-spin text-blue-600" />
        </div>
      ) : error ? (
        <div className="text-center">
          <p className="text-red-600">{error}</p>

          <button
            onClick={loadActivity}
            className="text-blue-600 mt-3"
          >
            Try Again
          </button>
        </div>
      ) : (
        <>
          <ActivityTimeline
            activities={data?.items || []}
          />

          {data && data.total_pages > 1 && (
            <Pagination
              page={page}
              totalPages={data.total_pages}
              total={data.total}
              pageSize={10}
              onPageChange={setPage}
            />
          )}
        </>
      )}
    </section>
  );
}
