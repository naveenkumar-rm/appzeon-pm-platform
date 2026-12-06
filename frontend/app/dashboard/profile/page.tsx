
"use client";

import { useEffect, useState } from "react";

import {
  UserRound,
  Mail,
  ShieldCheck,
  CalendarDays,
  FolderKanban,
  ListTodo,
  CheckCircle2,
  Clock,
  Loader2,
  RefreshCw,
} from "lucide-react";

import { useAuth } from "@/context/AuthContext";
import { dashboardService } from "@/services/dashboard.service";
import { getApiError } from "@/utils/api-error";
import { formatDate } from "@/utils/date";

import StatusBadge from "@/components/ui/StatusBadge";
import TaskProgress from "@/components/tasks/TaskProgress";

import type { DashboardResponse } from "@/types/dashboard";

export default function ProfilePage() {
  const { user } = useAuth();

  const [data, setData] =
    useState<DashboardResponse | null>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function loadStatistics() {
    setLoading(true);
    setError("");

    try {
      const response =
        await dashboardService.getDashboard();

      setData(response);
    } catch (err) {
      setError(getApiError(err));
    } finally {
      setLoading(false);
    }
  }


useEffect(() => {
  let cancelled = false;

  dashboardService.getDashboard()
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
}, []);

  if (!user) return null;

  const initials = user.full_name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((name) => name[0])
    .join("")
    .toUpperCase();

  const roleDescription = {
    admin: "Manage users, projects and organization tasks.",
    project_manager: "Manage assigned projects and review tasks.",
    developer: "Complete assigned tasks and report progress.",
  };

  const statistics = [
    {
      title: "Total Projects",
      value: data?.project_statistics.total_projects ?? 0,
      icon: FolderKanban,
      color: "bg-blue-100 text-blue-600",
    },
    {
      title: "Total Tasks",
      value: data?.task_statistics.total_tasks ?? 0,
      icon: ListTodo,
      color: "bg-violet-100 text-violet-600",
    },
    {
      title: "Completed Tasks",
      value: data?.task_statistics.completed_tasks ?? 0,
      icon: CheckCircle2,
      color: "bg-green-100 text-green-600",
    },
    {
      title: "Pending Tasks",
      value: data?.task_statistics.pending_tasks ?? 0,
      icon: Clock,
      color: "bg-amber-100 text-amber-600",
    },
  ];

  return (
    <div className="space-y-6">

      <div>
        <h1 className="text-2xl sm:text-3xl font-bold">
          My Profile
        </h1>

        <p className="text-slate-500 mt-2">
          View your account information and work statistics.
        </p>
      </div>

      <section className="bg-white border border-slate-200
        rounded-xl overflow-hidden shadow-sm">

        <div className="h-32 bg-gradient-to-r
          from-slate-900 to-blue-700" />

        <div className="px-6 pb-6">

          <div className="flex flex-wrap items-end
            gap-4 -mt-12 relative">

            <div className="w-24 h-24 rounded-full
              border-4 border-white bg-blue-100
              text-blue-700 flex items-center
              justify-center text-3xl font-bold shadow">
              {initials}
            </div>

            <div className="pt-14 pb-1 min-w-0">
              <h2 className="text-2xl font-bold">
                {user.full_name}
              </h2>

              <p className="text-slate-500 break-all">
                {user.email}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2 mt-5">
            <StatusBadge value={user.role} />

            <StatusBadge
              value={user.is_active ? "active" : "inactive"}
            />
          </div>

          <p className="text-slate-600 mt-4">
            {roleDescription[user.role]}
          </p>
        </div>
      </section>

      <section className="bg-white border border-slate-200
        rounded-xl p-6 shadow-sm">

        <h2 className="text-lg font-semibold mb-5">
          Account Information
        </h2>

        <div className="grid grid-cols-1
          md:grid-cols-2 gap-5">

          {[
            {
              label: "Full Name",
              value: user.full_name,
              icon: UserRound,
            },
            {
              label: "Email Address",
              value: user.email,
              icon: Mail,
            },
            {
              label: "Account Role",
              value: user.role.replaceAll("_", " "),
              icon: ShieldCheck,
            },
            {
              label: "Member Since",
              value: formatDate(user.created_at),
              icon: CalendarDays,
            },
            {
              label: "Last Updated",
              value: formatDate(user.updated_at),
              icon: CalendarDays,
            },
            {
              label: "Account ID",
              value: `#${user.id}`,
              icon: UserRound,
            },
          ].map((item) => (
            <div
              key={item.label}
              className="flex items-center gap-4
                bg-slate-50 rounded-lg p-4"
            >
              <item.icon
                size={22}
                className="text-blue-600 shrink-0"
              />

              <div className="min-w-0">
                <p className="text-sm text-slate-500">
                  {item.label}
                </p>

                <p className="font-medium  break-words">
                  {item.value}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <div className="flex items-center justify-between">
        <h2 className="text-xl font-semibold">
          {user.role === "admin"
            ? "Organization Statistics"
            : "My Work Statistics"}
        </h2>

        <button
          onClick={loadStatistics}
          disabled={loading}
          className="flex items-center gap-2
            border border-slate-300 bg-white
            rounded-lg px-3 py-2 text-sm
            disabled:opacity-50"
        >
          <RefreshCw size={16} />
          Refresh
        </button>
      </div>

      {loading ? (
        <div className="py-12 flex justify-center">
          <Loader2 className="animate-spin text-blue-600" />
        </div>
      ) : error ? (
        <div className="bg-white border border-red-200
          rounded-xl p-6 text-center">

          <p role="alert" className="text-red-600">
            {error}
          </p>

          <button
            onClick={loadStatistics}
            className="text-blue-600 mt-3"
          >
            Try Again
          </button>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1
            sm:grid-cols-2 xl:grid-cols-4 gap-4">

            {statistics.map((item) => (
              <div
                key={item.title}
                className="bg-white border border-slate-200
                  rounded-xl p-5 shadow-sm"
              >
                <div className={`w-11 h-11 rounded-lg
                  flex items-center justify-center
                  ${item.color}`}>

                  <item.icon size={22} />
                </div>

                <p className="text-sm text-slate-500 mt-4">
                  {item.title}
                </p>

                <p className="text-3xl font-bold mt-1">
                  {item.value}
                </p>
              </div>
            ))}
          </div>

          <section className="bg-white border
            border-slate-200 rounded-xl p-6 shadow-sm">

            <h2 className="text-lg font-semibold mb-5">
              Overall Task Completion
            </h2>

            <TaskProgress
              progress={
                data?.task_statistics.completion_percentage ?? 0
              }
            />
          </section>
        </>
      )}

      <section className="bg-white border border-slate-200
        rounded-xl p-5">

        <div className="flex items-center gap-3">
          <ShieldCheck className="text-green-600" />

          <h2 className="font-semibold">
            Account Security
          </h2>
        </div>

        <p className="text-sm text-slate-500 mt-3">
          Your account is protected by authentication
          and role-based access control.
          Contact your administrator for account changes.
        </p>
      </section>
    </div>
  );
}
