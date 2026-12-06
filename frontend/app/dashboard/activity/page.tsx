
"use client";

import {
  useState,
  useEffect,
  useCallback,
} from "react";

import {
  History,
  Loader2,
  RefreshCw,
} from "lucide-react";

import { useAuth } from "@/context/AuthContext";
import { activityService } from "@/services/activity.service";
import { getProjectOptions } from "@/services/project-options";
import { getApiError } from "@/utils/api-error";

import ActivityTimeline from "@/components/activity/ActivityTimeline";
import Pagination from "@/components/ui/Pagination";

import type {
  ActivityListResponse,
} from "@/types/activity";

import type { Project } from "@/types/project";

export default function ActivityPage() {
  const { user } = useAuth();

  const [data, setData] =
    useState<ActivityListResponse | null>(null);

  const [projects, setProjects] =
    useState<Project[]>([]);

  const [projectId, setProjectId] = useState("");
  const [projectError, setProjectError] = useState("");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    getProjectOptions()
      .then(setProjects)
      .catch((err) =>
        setProjectError(getApiError(err))
      );
  }, []);

  const loadActivity = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response =
        await activityService.getActivities({
          page,
          page_size: 10,
          project_id: projectId
            ? Number(projectId)
            : undefined,
        });

      setData(response);
    } catch (err) {
      setError(getApiError(err));
    } finally {
      setLoading(false);
    }
  }, [page, projectId]);


useEffect(() => {
  let cancelled = false;

  activityService.getActivities({
    page,
    page_size: 10,
    project_id: projectId
      ? Number(projectId)
      : undefined,
  })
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
}, [page, projectId]);


  return (
    <div className="space-y-6">
      <div className="flex flex-wrap
        justify-between items-center gap-4">

        <div>
          <h1 className="text-2xl sm:text-3xl font-bold">
            Activity History
          </h1>

          <p className="text-slate-500 mt-2">
            {user?.role === "admin"
              ? "Monitor activity across all projects."
              : "Track activity within your permitted tasks and projects."}
          </p>
        </div>

        <button
          onClick={loadActivity}
          className="flex items-center gap-2 bg-white
            border border-slate-300 rounded-lg px-4 py-2.5"
        >
          <RefreshCw size={17} />
          Refresh
        </button>
      </div>

      <section className="bg-white border border-slate-200
        rounded-xl shadow-sm p-5 space-y-5">

        <div className="flex flex-wrap
          items-center justify-between gap-3">

          <div className="flex items-center gap-2">
            <History className="text-blue-600" />

            <h2 className="font-semibold">
              Activity Log
            </h2>
          </div>

          <select
            aria-label="Filter activity by project"
            value={projectId}
            onChange={(e) => {
              setProjectId(e.target.value);
              setPage(1);
            }}
            className="border border-slate-300
              rounded-lg px-3 py-2.5"
          >
            <option value="">All Projects</option>

            {projects.map((project) => (
              <option
                key={project.id}
                value={project.id}
              >
                {project.name}
              </option>
            ))}
          </select>
        </div>

        {projectError && (
          <p className="text-sm text-red-600">
            Project filter unavailable: {projectError}
          </p>
        )}

        {loading ? (
          <div className="py-16 flex justify-center">
            <Loader2 className="animate-spin text-blue-600" />
          </div>
        ) : error ? (
          <div className="text-center py-8">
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
    </div>
  );
}
