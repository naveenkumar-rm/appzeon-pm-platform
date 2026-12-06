
"use client";
import TaskComments from "@/components/tasks/TaskComments";
import TaskActivity from "@/components/tasks/TaskActivity";
import {
  useEffect,
  useState,
  useCallback,
  useRef,
} from "react";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";

import {
  ArrowLeft,
  ListTodo,
  CalendarDays,
  FolderKanban,
  Pencil,
  Trash2,
  Loader2,
  AlertTriangle,
  RefreshCw,
} from "lucide-react";

import toast from "react-hot-toast";

import { useAuth } from "@/context/AuthContext";
import { taskService } from "@/services/task.service";
import { projectService } from "@/services/project.service";

import { getApiError } from "@/utils/api-error";
import { formatDate, isOverdue } from "@/utils/date";

import StatusBadge from "@/components/ui/StatusBadge";
import TaskProgress from "@/components/tasks/TaskProgress";
import TaskForm from "@/components/tasks/TaskForm";
import TaskAssignment from "@/components/tasks/TaskAssignment";
import DeveloperWorkflow from "@/components/tasks/DeveloperWorkflow";
import TaskReview from "@/components/tasks/TaskReview";

import type { Task } from "@/types/task";
import type { Project } from "@/types/project";

export default function TaskDetailsPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();

  const taskId = Number(params.id);
  const { user } = useAuth();

  const canManage =
    user?.role === "admin" ||
    user?.role === "project_manager";

  const [task, setTask] = useState<Task | null>(null);
  const [project, setProject] =
    useState<Project | null>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [editing, setEditing] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const requestId = useRef(0);

  const loadTask = useCallback(async () => {
    const currentRequest = ++requestId.current;

    setLoading(true);
    setError("");

    try {
      if (
        !Number.isInteger(taskId) ||
        taskId <= 0 ||
        taskId > 2147483647
      ) {
        throw new Error("Invalid task ID.");
      }

      const response =
        await taskService.getTask(taskId);

      if (currentRequest !== requestId.current) return;

      setTask(response);
      setProject(null);

      try {
        const projectResponse =
          await projectService.getProject(
            response.project_id
          );

        if (currentRequest === requestId.current) {
          setProject(projectResponse);
        }
      } catch {
        // Task details remain available if project
        // information cannot be loaded.
      }
    } catch (err) {
      if (currentRequest === requestId.current) {
        setTask(null);

        setError(
          getApiError(
            err,
            "Task not found or unavailable."
          )
        );
      }
    } finally {
      if (currentRequest === requestId.current) {
        setLoading(false);
      }
    }
  }, [taskId]);

 useEffect(() => {
  const requestCounter = requestId;

  const timer = window.setTimeout(() => {
    void loadTask();
  }, 0);

  return () => {
    window.clearTimeout(timer);
    requestCounter.current++;
  };
}, [loadTask]);

  async function deleteTask() {
    if (!task || deleting) return;

    if (!window.confirm(
      `Permanently delete "${task.title}" and its comments?`
    )) return;

    setDeleting(true);

    try {
      await taskService.deleteTask(task.id);

      toast.success("Task deleted successfully.");
      router.replace("/dashboard/tasks");
    } catch (err) {
      toast.error(getApiError(err));
    } finally {
      setDeleting(false);
    }
  }

  if (loading) {
    return (
      <div className="py-24 flex items-center
        justify-center gap-3 text-slate-500">
        <Loader2 className="animate-spin text-blue-600" />
        Loading task...
      </div>
    );
  }

  if (error || !task) {
    return (
      <div className="bg-white rounded-xl
        border border-red-200 p-10 text-center">

        <AlertTriangle
          size={36}
          className="mx-auto text-red-500 mb-4"
        />

        <p className="text-red-600">
          {error || "Task not found."}
        </p>

        <Link
          href="/dashboard/tasks"
          className="inline-block mt-5 text-blue-600"
        >
          Back to Tasks
        </Link>
      </div>
    );
  }

  const isAssignedDeveloper =
    user?.role === "developer" &&
    task.assigned_to === user.id;

  return (
    <div className="space-y-6">

      <div className="flex flex-wrap items-center
        justify-between gap-3">

        <Link
          href="/dashboard/tasks"
          className="inline-flex items-center gap-2
            text-sm text-slate-600 hover:text-blue-600"
        >
          <ArrowLeft size={18} />
          Back to Tasks
        </Link>

        <button
          onClick={loadTask}
          className="flex items-center gap-2
            border border-slate-300 bg-white
            rounded-lg px-3 py-2 text-sm"
        >
          <RefreshCw size={16} />
          Refresh
        </button>
      </div>

      <section className="bg-white border border-slate-200
        rounded-xl p-6 shadow-sm">

        <div className="flex flex-wrap items-start
          justify-between gap-4">

          <div className="flex items-start gap-4">
            <div className="bg-blue-100 text-blue-600
              rounded-xl p-3">
              <ListTodo size={28} />
            </div>

            <div>
              <p className="text-xs text-slate-400">
                Task #{task.id}
              </p>

              <h1 className="text-2xl sm:text-3xl
                font-bold break-words">
                {task.title}
              </h1>

              <div className="flex flex-wrap gap-2 mt-3">
                <StatusBadge value={task.status} />
                <StatusBadge value={task.priority} />
              </div>
            </div>
          </div>

          {canManage && (
            <div className="flex gap-2">
              <button
                onClick={() => setEditing(true)}
                className="flex items-center gap-2
                  border border-slate-300 rounded-lg
                  px-3 py-2 text-blue-600"
              >
                <Pencil size={17} />
                Edit
              </button>

              <button
                onClick={deleteTask}
                disabled={deleting}
                className="flex items-center gap-2
                  border border-red-200 rounded-lg
                  px-3 py-2 text-red-600
                  disabled:opacity-50"
              >
                <Trash2 size={17} />
                Delete
              </button>
            </div>
          )}
        </div>

        <Link
          href={`/dashboard/projects/${task.project_id}`}
          className="inline-flex items-center gap-2
            text-blue-600 text-sm mt-5"
        >
          <FolderKanban size={18} />
          {project?.name || `Project #${task.project_id}`}
        </Link>

        <div className="mt-6">
          <h2 className="font-semibold mb-2">
            Description
          </h2>

          <p className="text-slate-600 whitespace-pre-wrap
            break-words">
            {task.description || "No description provided."}
          </p>
        </div>

        <div className="mt-6 grid grid-cols-1
          sm:grid-cols-2 xl:grid-cols-4 gap-4">

          {[
            ["Start Date", task.start_date],
            ["Due Date", task.deadline],
            ["Created Date", task.created_at],
            ["Last Updated", task.updated_at],
          ].map(([label, value]) => (
            <div
              key={label}
              className="bg-slate-50 rounded-lg p-4"
            >
              <CalendarDays
                size={19}
                className="text-blue-600 mb-2"
              />

              <p className="text-sm text-slate-500">
                {label}
              </p>

              <p className="font-semibold mt-1">
                {formatDate(value)}
              </p>
            </div>
          ))}
        </div>

        {task.completed_at && (
          <p className="mt-4 text-sm text-green-700">
            Completed on {formatDate(task.completed_at)}
          </p>
        )}

        {isOverdue(task.deadline, task.status) && (
          <div className="mt-5 bg-red-50 text-red-700
            rounded-lg p-3 flex items-center gap-2">
            <AlertTriangle size={18} />
            This task is overdue.
          </div>
        )}
      </section>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">

        {canManage && (
          <>
            <TaskAssignment
  key={`${task.id}-${task.assigned_to}`}
  task={task}
  onUpdate={setTask}
/>

            <section className="bg-white border
              border-slate-200 rounded-xl p-5 shadow-sm">

              <h2 className="text-lg font-semibold mb-5">
                Task Progress
              </h2>

              <TaskProgress progress={task.progress} />
            </section>

            <div className="xl:col-span-2">
              <TaskReview
                task={task}
                onUpdate={setTask}
              />
            </div>
          </>
        )}

        {isAssignedDeveloper && (
          <div className="xl:col-span-2">
            <DeveloperWorkflow
  key={`${task.id}-${task.progress}-${task.status}`}
  task={task}
  onUpdate={setTask}
/>
          </div>
        )}
      </div>


      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
        <TaskComments
          key={`comments-${task.id}`}
          taskId={task.id}
          refreshKey={task.updated_at}
        />

        <TaskActivity
          key={`activity-${task.id}`}
          taskId={task.id}
          refreshKey={task.updated_at}
        />
      </div>

      {editing && canManage && (
        <TaskForm
          task={task}
          onClose={() => setEditing(false)}
          onSuccess={loadTask}
        />
      )}
    </div>
  );
}
