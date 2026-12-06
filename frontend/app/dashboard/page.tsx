
"use client";

import {
  useCallback,
  useEffect,
  useState,
} from "react";

import {
  Users,
  FolderKanban,
  ListTodo,
  CheckCircle2,
  Clock,
  AlertTriangle,
  TrendingUp,
  ClipboardCheck,
  Loader2,
  RefreshCw,
  UserCheck,
  PlayCircle,
} from "lucide-react";

import { useAuth } from "@/context/AuthContext";

import {
  dashboardService,
} from "@/services/dashboard.service";

import type {
  DashboardResponse,
} from "@/types/dashboard";

import StatCard from "@/components/dashboard/StatCard";
import TaskStatusChart from "@/components/dashboard/TaskStatusChart";
import TaskPriorityChart from "@/components/dashboard/TaskPriorityChart";
import RecentActivity from "@/components/dashboard/RecentActivity";

export default function DashboardPage() {
  const { user } = useAuth();

  const [data, setData] =
    useState<DashboardResponse | null>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response =
        await dashboardService.getDashboard();

      setData(response);
    } catch {
      setError(
        "Unable to load dashboard statistics. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
  let cancelled = false;

  dashboardService.getDashboard()
    .then((response) => {
      if (!cancelled) {
        setData(response);
        setError("");
      }
    })
    .catch(() => {
      if (!cancelled) {
        setError(
          "Unable to load dashboard statistics. Please try again."
        );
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
}, []);

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center
        justify-center">

        <div className="flex items-center gap-3
          text-slate-500">

          <Loader2 className="animate-spin text-blue-600" />

          Loading dashboard...
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="bg-white rounded-xl
        border border-red-200 p-8 text-center">

        <AlertTriangle
          className="mx-auto text-red-500"
          size={36}
        />

        <h2 className="mt-4 font-semibold text-lg">
          Dashboard unavailable
        </h2>

        <p className="mt-2 text-slate-500">
          {error}
        </p>

        <button
          onClick={loadDashboard}
          className="mt-5 bg-blue-600 text-white
            px-5 py-2.5 rounded-lg"
        >
          Try Again
        </button>
      </div>
    );
  }

  const projects = data.project_statistics;
  const tasks = data.task_statistics;
  const users = data.user_statistics;

  const roleDescriptions = {
    admin:
      "Monitor your organization, projects and team performance.",
    project_manager:
      "Manage your assigned projects and track team progress.",
    developer:
      "Track your assigned tasks, deadlines and personal progress.",
  };

  return (
    <div className="space-y-6">

      {/* Welcome section */}

      <div className="flex flex-wrap items-center
        justify-between gap-4">

        <div>
          <h1 className="text-2xl sm:text-3xl
            font-bold text-slate-900">
            Welcome back, {user?.full_name}!
          </h1>

          <p className="mt-2 text-slate-500">
            {roleDescriptions[data.role]}
          </p>
        </div>

        <button
          onClick={loadDashboard}
          className="flex items-center gap-2 bg-white
            border border-slate-200 rounded-lg
            px-4 py-2.5 text-sm hover:bg-slate-100"
        >
          <RefreshCw size={16} />
          Refresh
        </button>
      </div>

      {/* Administrator-only statistics */}

      {data.role === "admin" && users && (
        <section className="space-y-3">
          <h2 className="text-lg font-semibold">
            Organization Overview
          </h2>

          <div className="grid grid-cols-1
            sm:grid-cols-2 xl:grid-cols-4 gap-4">

            <StatCard
              title="Total Users"
              value={users.total_users}
              icon={Users}
              color="bg-blue-100 text-blue-600"
            />

            <StatCard
              title="Active Users"
              value={users.active_users}
              icon={UserCheck}
              color="bg-green-100 text-green-600"
            />

            <StatCard
              title="Project Managers"
              value={users.total_managers}
              icon={Users}
              color="bg-violet-100 text-violet-600"
            />

            <StatCard
              title="Developers"
              value={users.total_developers}
              icon={Users}
              color="bg-cyan-100 text-cyan-600"
            />
          </div>
        </section>
      )}

      {/* Project statistics */}

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">
          Project Overview
        </h2>

        <div className="grid grid-cols-1
          sm:grid-cols-2 xl:grid-cols-4 gap-4">

          <StatCard
            title={
              data.role === "admin"
                ? "Total Projects"
                : "Assigned Projects"
            }
            value={projects.total_projects}
            icon={FolderKanban}
            color="bg-blue-100 text-blue-600"
          />

          <StatCard
            title="In Progress"
            value={projects.in_progress_projects}
            icon={PlayCircle}
            color="bg-violet-100 text-violet-600"
          />

          <StatCard
            title="Completed Projects"
            value={projects.completed_projects}
            icon={CheckCircle2}
            color="bg-green-100 text-green-600"
          />

          <StatCard
            title="Overdue Projects"
            value={projects.overdue_projects}
            icon={AlertTriangle}
            color="bg-red-100 text-red-600"
          />
        </div>
      </section>

      {/* Task statistics */}

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">
          Task Overview
        </h2>

        <div className="grid grid-cols-1
          sm:grid-cols-2 xl:grid-cols-4 gap-4">

          <StatCard
            title={
              data.role === "developer"
                ? "My Assigned Tasks"
                : "Total Tasks"
            }
            value={tasks.total_tasks}
            icon={ListTodo}
            color="bg-blue-100 text-blue-600"
          />

          <StatCard
            title="Assigned Tasks"
            value={tasks.assigned_tasks}
            icon={UserCheck}
            color="bg-cyan-100 text-cyan-600"
          />

          <StatCard
            title="Pending Tasks"
            value={tasks.pending_tasks}
            icon={Clock}
            color="bg-amber-100 text-amber-600"
          />

          <StatCard
            title="In Progress"
            value={tasks.in_progress_tasks}
            icon={PlayCircle}
            color="bg-blue-100 text-blue-600"
          />

          <StatCard
            title="In Review"
            value={tasks.in_review_tasks}
            icon={ClipboardCheck}
            color="bg-violet-100 text-violet-600"
          />

          <StatCard
            title="Completed Tasks"
            value={tasks.completed_tasks}
            icon={CheckCircle2}
            color="bg-green-100 text-green-600"
          />

          <StatCard
            title="Overdue Tasks"
            value={tasks.overdue_tasks}
            icon={AlertTriangle}
            color="bg-red-100 text-red-600"
          />

          <StatCard
            title="Completion Rate"
            value={`${tasks.completion_percentage}%`}
            icon={TrendingUp}
            color="bg-emerald-100 text-emerald-600"
          />
        </div>
      </section>

      {/* Completion progress */}

      <section className="bg-white border
        border-slate-200 rounded-xl p-5 shadow-sm">

        <div className="flex items-center justify-between">
          <h2 className="font-semibold">
            Overall Task Completion
          </h2>

          <span className="font-bold text-green-600">
            {tasks.completion_percentage}%
          </span>
        </div>

        <div
          role="progressbar"
          aria-label="Task completion"
          aria-valuenow={tasks.completion_percentage}
          aria-valuemin={0}
          aria-valuemax={100}
          className="mt-4 h-3 rounded-full
            bg-slate-100 overflow-hidden"
        >
          <div
            className="h-full bg-green-500 rounded-full
              transition-all duration-500"
            style={{
              width: `${tasks.completion_percentage}%`,
            }}
          />
        </div>

        <p className="mt-3 text-sm text-slate-500">
          {tasks.completed_tasks} of {tasks.total_tasks}
          {" "}tasks completed
        </p>
      </section>

      {/* Analytics charts */}

      <section className="grid grid-cols-1
        xl:grid-cols-2 gap-5">

        <TaskStatusChart
          data={data.task_status_distribution}
        />

        <TaskPriorityChart
          data={data.task_priority_distribution}
        />
      </section>

      {/* Recent activity */}

      <RecentActivity
        activities={data.recent_activity}
      />
    </div>
  );
}
