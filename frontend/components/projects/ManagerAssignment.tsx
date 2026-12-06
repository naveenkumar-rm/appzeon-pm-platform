
"use client";

import { useEffect, useState } from "react";
import { UserRound, Loader2 } from "lucide-react";
import toast from "react-hot-toast";

import { userService } from "@/services/user.service";
import { projectService } from "@/services/project.service";
import { getApiError } from "@/utils/api-error";

import type { User } from "@/types/auth";
import type { Project } from "@/types/project";

export default function ManagerAssignment({
  project,
  onRefresh,
}: {
  project: Project;
  onRefresh: () => Promise<void>;
}) {
  const [managers, setManagers] = useState<User[]>([]);

  const [currentManager, setCurrentManager] =
    useState<User | null>(null);

  const [selected, setSelected] = useState(
    project.manager_id?.toString() || ""
  );

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");


useEffect(() => {
  let cancelled = false;

  async function loadManagers() {
    try {
      const first = await userService.getUsers({
        role: "project_manager",
        is_active: true,
        page: 1,
        page_size: 100,
      });

      const results = [...first.items];

      for (let page = 2; page <= first.total_pages; page++) {
        const response = await userService.getUsers({
          role: "project_manager",
          is_active: true,
          page,
          page_size: 100,
        });

        if (cancelled) return;

        results.push(...response.items);
      }

      const manager = project.manager_id
        ? await userService.getUser(project.manager_id)
        : null;

      if (!cancelled) {
        setManagers(results);
        setCurrentManager(manager);
        setError("");
      }
    } catch (err) {
      if (!cancelled) {
        setError(getApiError(err));
      }
    } finally {
      if (!cancelled) {
        setLoading(false);
      }
    }
  }

  loadManagers();

  return () => {
    cancelled = true;
  };
}, [project.manager_id]);


  async function assignManager() {
    if (!selected || saving) return;

    setSaving(true);

    try {
      await projectService.assignManager(
        project.id,
        Number(selected)
      );

      toast.success("Project manager assigned successfully.");
      await onRefresh();
    } catch (err) {
      toast.error(getApiError(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="bg-white border border-slate-200
      rounded-xl p-5 shadow-sm space-y-4">

      <div className="flex items-center gap-3">
        <UserRound className="text-blue-600" />

        <h2 className="text-lg font-semibold">
          Project Manager
        </h2>
      </div>

      <div className="bg-slate-50 rounded-lg p-4">
        <p className="text-xs text-slate-500">
          Current Manager
        </p>

        <p className="font-semibold mt-1">
          {loading
            ? "Loading..."
            : currentManager?.full_name ||
              (project.manager_id
                ? `Manager #${project.manager_id}`
                : "Not assigned")}
        </p>

        <p className="text-sm text-slate-500">
          {currentManager?.email}
        </p>
      </div>

      {error && (
        <p className="text-sm text-red-600">
          {error}
        </p>
      )}

      <select
        aria-label="Assign project manager"
        value={selected}
        onChange={(e) => setSelected(e.target.value)}
        disabled={loading || saving || !!error}
        className="w-full border border-slate-300
          rounded-lg px-3 py-2.5"
      >
        <option value="">Select manager</option>

        {managers.map((manager) => (
          <option key={manager.id} value={manager.id}>
            {manager.full_name}
          </option>
        ))}
      </select>

      <button
        onClick={assignManager}
        disabled={
          loading ||
          saving ||
          !!error ||
          !selected ||
          Number(selected) === project.manager_id
        }
        className="bg-blue-600 text-white
          rounded-lg px-4 py-2.5 flex
          items-center gap-2 disabled:opacity-50"
      >
        {saving && (
          <Loader2 size={17} className="animate-spin" />
        )}

        Assign Manager
      </button>
    </section>
  );
}
