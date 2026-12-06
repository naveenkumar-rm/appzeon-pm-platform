
"use client";

import { useEffect, useState } from "react";
import {
  Users,
  UserPlus,
  Trash2,
  Loader2,
} from "lucide-react";
import toast from "react-hot-toast";

import { projectService } from "@/services/project.service";
import { userService } from "@/services/user.service";
import { getApiError } from "@/utils/api-error";
import { formatDate } from "@/utils/date";

import StatusBadge from "@/components/ui/StatusBadge";

import type { User } from "@/types/auth";
import type { ProjectMember } from "@/types/project";

export default function ProjectTeam({
  projectId,
  members,
  isAdmin,
  onRefresh,
}: {
  projectId: number;
  members: ProjectMember[];
  isAdmin: boolean;
  onRefresh: () => Promise<void>;
}) {
  const [developers, setDevelopers] =
    useState<User[]>([]);

  const [selected, setSelected] = useState("");
  const [loading, setLoading] = useState(isAdmin);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!isAdmin) return;

    async function loadDevelopers() {
      try {
        const first = await userService.getUsers({
          role: "developer",
          is_active: true,
          page: 1,
          page_size: 100,
        });

        const results = [...first.items];

        for (
          let page = 2;
          page <= first.total_pages;
          page++
        ) {
          const response = await userService.getUsers({
            role: "developer",
            is_active: true,
            page,
            page_size: 100,
          });

          results.push(...response.items);
        }

        setDevelopers(results);
      } catch (err) {
        setError(getApiError(err));
      } finally {
        setLoading(false);
      }
    }

    loadDevelopers();
  }, [isAdmin]);

  const availableDevelopers = developers.filter(
    (developer) =>
      !members.some(
        (member) => member.user_id === developer.id
      )
  );

  async function addDeveloper() {
    if (!selected || saving) return;

    setSaving(true);

    try {
      await projectService.addMember(
        projectId,
        Number(selected)
      );

      setSelected("");
      toast.success("Developer assigned successfully.");
      await onRefresh();
    } catch (err) {
      toast.error(getApiError(err));
    } finally {
      setSaving(false);
    }
  }

  async function removeDeveloper(member: ProjectMember) {
    if (saving) return;

    if (!window.confirm(
      `Remove ${member.full_name || "this developer"} from the project?`
    )) return;

    setSaving(true);

    try {
      await projectService.removeMember(
        projectId,
        member.user_id
      );

      toast.success("Developer removed successfully.");
      await onRefresh();
    } catch (err) {
      toast.error(getApiError(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="bg-white border border-slate-200
      rounded-xl p-5 shadow-sm space-y-5">

      <div className="flex items-center gap-3">
        <Users className="text-blue-600" />

        <div>
          <h2 className="text-lg font-semibold">
            Project Team
          </h2>

          <p className="text-sm text-slate-500">
            {members.length} assigned developers
          </p>
        </div>
      </div>

      {isAdmin && (
        <div className="space-y-2">
          {error && (
            <p className="text-sm text-red-600">
              {error}
            </p>
          )}

          <div className="flex flex-wrap gap-3">
            <select
              aria-label="Select developer"
              value={selected}
              onChange={(e) => setSelected(e.target.value)}
              disabled={loading || saving || !!error}
              className="flex-1 min-w-[180px]
                border border-slate-300
                rounded-lg px-3 py-2.5"
            >
              <option value="">
                {loading
                  ? "Loading developers..."
                  : "Select developer"}
              </option>

              {availableDevelopers.map((developer) => (
                <option
                  key={developer.id}
                  value={developer.id}
                >
                  {developer.full_name}
                </option>
              ))}
            </select>

            <button
              onClick={addDeveloper}
              disabled={!selected || saving || loading}
              className="bg-blue-600 text-white
                rounded-lg px-4 py-2.5 flex
                items-center gap-2 disabled:opacity-50"
            >
              {saving
                ? <Loader2 size={17} className="animate-spin" />
                : <UserPlus size={17} />}

              Add Developer
            </button>
          </div>
        </div>
      )}

      {members.length === 0 ? (
        <p className="py-8 text-center text-slate-500">
          No developers assigned yet.
        </p>
      ) : (
        <div className="divide-y divide-slate-100">
          {members.map((member) => (
            <div
              key={member.id}
              className="flex flex-wrap items-center
                gap-3 py-4"
            >
              <div className="w-11 h-11 shrink-0
                rounded-full bg-blue-100 text-blue-700
                flex items-center justify-center font-bold">
                {(member.full_name || "D")
                  .charAt(0).toUpperCase()}
              </div>

              <div className="flex-1 min-w-0">
                <p className="font-medium break-words">
                  {member.full_name ||
                    `Developer #${member.user_id}`}
                </p>

                <p className="text-sm text-slate-500 break-all">
                  {member.email}
                </p>

                <p className="text-xs text-slate-400 mt-1">
                  Assigned: {formatDate(member.assigned_at)}
                </p>
              </div>

              {member.is_active !== null &&
                member.is_active !== undefined && (
                  <StatusBadge
                    value={member.is_active
                      ? "active"
                      : "inactive"}
                  />
              )}

              {isAdmin && (
                <button
                  onClick={() => removeDeveloper(member)}
                  disabled={saving}
                  title="Remove developer"
                  aria-label="Remove developer"
                  className="p-2 rounded-lg text-red-600
                    hover:bg-red-50 disabled:opacity-50"
                >
                  <Trash2 size={18} />
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
