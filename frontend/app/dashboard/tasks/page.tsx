
"use client";

import {
  useState,
  useEffect,
  useCallback,
  useRef,
} from "react";

import Link from "next/link";

import {
  Plus,
  Search,
  Pencil,
  Trash2,
  Eye,
  Loader2,
  ListTodo,
  RefreshCw,
} from "lucide-react";

import toast from "react-hot-toast";

import { useAuth } from "@/context/AuthContext";
import { taskService } from "@/services/task.service";
import { getProjectOptions } from "@/services/project-options";
import { getApiError } from "@/utils/api-error";
import { formatDate, isOverdue } from "@/utils/date";

import StatusBadge from "@/components/ui/StatusBadge";
import Pagination from "@/components/ui/Pagination";
import TaskProgress from "@/components/tasks/TaskProgress";
import TaskForm from "@/components/tasks/TaskForm";

import type { Project } from "@/types/project";

import type {
  Task,
  TaskStatus,
  TaskPriority,
  TaskFilters,
  TaskListResponse,
} from "@/types/task";

export default function TasksPage() {
  const { user } = useAuth();

  const canManage =
    user?.role === "admin" ||
    user?.role === "project_manager";

  const [data, setData] =
    useState<TaskListResponse | null>(null);

  const [projects, setProjects] =
    useState<Project[]>([]);

  const [projectError, setProjectError] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] =
    useState("");

  const [status, setStatus] =
    useState<TaskStatus | "">("");

  const [priority, setPriority] =
    useState<TaskPriority | "">("");

  const [projectId, setProjectId] = useState("");
  const [overdue, setOverdue] = useState(false);

  const [sortBy, setSortBy] =
    useState<NonNullable<TaskFilters["sort_by"]>>(
      "newest"
    );

  const [page, setPage] = useState(1);
  const [formOpen, setFormOpen] = useState(false);

  const [editingTask, setEditingTask] =
    useState<Task | undefined>();

  const [deleting, setDeleting] = useState(false);

  const requestId = useRef(0);
  const pageSize = 10;


  useEffect(() => {
    let cancelled = false;

    getProjectOptions()
      .then((result) => {
        if (!cancelled) setProjects(result);
      })
      .catch((err) => {
        if (!cancelled) {
          setProjectError(getApiError(err));
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search.trim());
      setPage(1);
    }, 350);

    return () => clearTimeout(timer);
  }, [search]);


  const loadTasks = useCallback(async () => {
    const currentRequest = ++requestId.current;

    setLoading(true);
    setError("");

    try {
      const response = await taskService.getTasks({
        page,
        page_size: pageSize,
        search: debouncedSearch || undefined,
        status: status || undefined,
        priority: priority || undefined,
        project_id: projectId
          ? Number(projectId)
          : undefined,
        overdue: overdue ? true : undefined,
        sort_by: sortBy,
      });

      if (currentRequest !== requestId.current) return;

      if (
        page > Math.max(response.total_pages, 1)
      ) {
        setPage(Math.max(response.total_pages, 1));
        return;
      }

      setData(response);
    } catch (err) {
      if (currentRequest === requestId.current) {
        setError(getApiError(err));
      }
    } finally {
      if (currentRequest === requestId.current) {
        setLoading(false);
      }
    }
  }, [
    page,
    debouncedSearch,
    status,
    priority,
    projectId,
    overdue,
    sortBy,
  ]);

 useEffect(() => {
  const requestCounter = requestId;

  const timer = window.setTimeout(() => {
    void loadTasks();
  }, 0);

  return () => {
    window.clearTimeout(timer);
    requestCounter.current++;
  };
}, [loadTasks]);

  function projectName(id: number) {
    return projects.find(
      (project) => project.id === id
    )?.name || `Project #${id}`;
  }

  async function deleteTask(task: Task) {
    if (deleting) return;

    if (!window.confirm(
      `Permanently delete "${task.title}" and its comments?`
    )) return;

    setDeleting(true);

    try {
      await taskService.deleteTask(task.id);

      toast.success("Task deleted successfully.");

      await loadTasks();
    } catch (err) {
      toast.error(getApiError(err));
    } finally {
      setDeleting(false);
    }
  }

  const selectClass =
    "border border-slate-300 rounded-lg px-3 py-2.5";

  return (
    <div className="space-y-6">

      <div className="flex flex-wrap
        items-center justify-between gap-4">

        <div>
          <h1 className="text-2xl sm:text-3xl font-bold">
            {canManage
              ? "Task Management"
              : "My Tasks"}
          </h1>

          <p className="mt-2 text-slate-500">
            {canManage
              ? "Create, assign and monitor project tasks."
              : "Manage your assigned tasks and progress."}
          </p>
        </div>

        {canManage && (
          <button
            onClick={() => {
              setEditingTask(undefined);
              setFormOpen(true);
            }}
            className="bg-blue-600 text-white
              rounded-lg px-4 py-2.5 flex
              items-center gap-2"
          >
            <Plus size={19} />
            Create Task
          </button>
        )}
      </div>

      <div className="bg-white rounded-xl
        border border-slate-200 shadow-sm">

        <div className="p-4 space-y-3
          border-b border-slate-200">

          <div className="flex flex-wrap gap-3">
            <div className="relative flex-1 min-w-[200px]">
              <Search
                size={18}
                className="absolute left-3 top-3
                  text-slate-400"
              />

              <input
                aria-label="Search tasks"
                value={search}
                onChange={(e) =>
                  setSearch(e.target.value)
                }
                placeholder="Search tasks..."
                className="w-full border
                  border-slate-300 rounded-lg
                  pl-10 pr-3 py-2.5"
              />
            </div>

            <select
              aria-label="Filter by project"
              value={projectId}
              onChange={(e) => {
                setProjectId(e.target.value);
                setPage(1);
              }}
              className={selectClass}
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

            <button
              onClick={loadTasks}
              aria-label="Refresh tasks"
              className="border border-slate-300
                rounded-lg p-3"
            >
              <RefreshCw size={18} />
            </button>
          </div>

          {projectError && (
            <p className="text-sm text-red-600">
              Project filter unavailable: {projectError}
            </p>
          )}

          <div className="flex flex-wrap
            items-center gap-3">

            <select
              aria-label="Filter by status"
              value={status}
              onChange={(e) => {
                setStatus(
                  e.target.value as TaskStatus | ""
                );
                setPage(1);
              }}
              className={selectClass}
            >
              <option value="">All Statuses</option>
              <option value="pending">Pending</option>
              <option value="in_progress">
                In Progress
              </option>
              <option value="in_review">
                In Review
              </option>
              <option value="completed">
                Completed
              </option>
            </select>

            <select
              aria-label="Filter by priority"
              value={priority}
              onChange={(e) => {
                setPriority(
                  e.target.value as TaskPriority | ""
                );
                setPage(1);
              }}
              className={selectClass}
            >
              <option value="">All Priorities</option>
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
              <option value="critical">Critical</option>
            </select>

            <select
              aria-label="Sort tasks"
              value={sortBy}
              onChange={(e) => {
                setSortBy(
                  e.target.value as
                    NonNullable<TaskFilters["sort_by"]>
                );
                setPage(1);
              }}
              className={selectClass}
            >
              <option value="newest">
                Newest First
              </option>
              <option value="deadline_asc">
                Earliest Due Date
              </option>
              <option value="deadline_desc">
                Latest Due Date
              </option>
            </select>

            <label className="flex items-center
              gap-2 text-sm text-slate-600">

              <input
                type="checkbox"
                checked={overdue}
                onChange={(e) => {
                  setOverdue(e.target.checked);
                  setPage(1);
                }}
                className="accent-blue-600"
              />

              Overdue Only
            </label>
          </div>
        </div>

        {loading ? (
          <div className="py-20 flex items-center
            justify-center gap-3 text-slate-500">

            <Loader2
              className="animate-spin text-blue-600"
            />

            Loading tasks...
          </div>
        ) : error ? (
          <div className="p-10 text-center">
            <p role="alert" className="text-red-600">
              {error}
            </p>

            <button
              onClick={loadTasks}
              className="mt-4 text-blue-600"
            >
              Try Again
            </button>
          </div>
        ) : !data || data.items.length === 0 ? (
          <div className="py-20 text-center
            text-slate-500">

            <ListTodo
              size={42}
              className="mx-auto mb-4 text-slate-300"
            />

            No tasks found.
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-slate-50 text-slate-600">
                  <tr>
                    {[
                      "Task",
                      "Project",
                      "Priority",
                      "Status",
                      "Progress",
                      "Due Date",
                      "Actions",
                    ].map((heading) => (
                      <th
                        key={heading}
                        className="px-4 py-4 font-semibold
                          whitespace-nowrap"
                      >
                        {heading}
                      </th>
                    ))}
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100">
                  {data.items.map((task) => (
                    <tr
                      key={task.id}
                      className="hover:bg-slate-50"
                    >
                      <td className="px-4 py-4 min-w-[200px]">
                        <Link
                          href={`/dashboard/tasks/${task.id}`}
                          className="font-semibold
                            text-slate-800 hover:text-blue-600"
                        >
                          {task.title}
                        </Link>

                        <p className="text-xs text-slate-400 mt-1">
                          Task #{task.id}
                        </p>
                      </td>

                      <td className="px-4 py-4 min-w-[130px]">
                        {projectName(task.project_id)}
                      </td>

                      <td className="px-4 py-4">
                        <StatusBadge value={task.priority} />
                      </td>

                      <td className="px-4 py-4 whitespace-nowrap">
                        <StatusBadge value={task.status} />
                      </td>

                      <td className="px-4 py-4">
                        <TaskProgress progress={task.progress} />
                      </td>

                      <td className="px-4 py-4 whitespace-nowrap">
                        <p className={
                          isOverdue(task.deadline, task.status)
                            ? "text-red-600 font-medium"
                            : "text-slate-600"
                        }>
                          {formatDate(task.deadline)}
                        </p>

                        {isOverdue(
                          task.deadline,
                          task.status
                        ) && (
                          <p className="text-xs text-red-500">
                            Overdue
                          </p>
                        )}
                      </td>

                      <td className="px-4 py-4">
                        <div className="flex items-center gap-1">
                          <Link
                            href={`/dashboard/tasks/${task.id}`}
                            title="View task"
                            aria-label={`View ${task.title}`}
                            className="p-2 rounded-lg
                              text-slate-600 hover:bg-slate-100"
                          >
                            <Eye size={17} />
                          </Link>

                          {canManage && (
                            <>
                              <button
                                onClick={() => {
                                  setEditingTask(task);
                                  setFormOpen(true);
                                }}
                                aria-label={`Edit ${task.title}`}
                                title="Edit task"
                                className="p-2 rounded-lg
                                  text-blue-600 hover:bg-blue-50"
                              >
                                <Pencil size={17} />
                              </button>

                              <button
                                onClick={() => deleteTask(task)}
                                disabled={deleting}
                                aria-label={`Delete ${task.title}`}
                                title="Delete task"
                                className="p-2 rounded-lg
                                  text-red-600 hover:bg-red-50
                                  disabled:opacity-50"
                              >
                                <Trash2 size={17} />
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <Pagination
              page={page}
              totalPages={data.total_pages}
              total={data.total}
              pageSize={pageSize}
              onPageChange={setPage}
            />
          </>
        )}
      </div>

      {formOpen && canManage && (
        <TaskForm
          task={editingTask}
          onClose={() => {
            setFormOpen(false);
            setEditingTask(undefined);
          }}
          onSuccess={loadTasks}
        />
      )}
    </div>
  );
}
