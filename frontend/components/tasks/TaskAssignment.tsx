
"use client";

import { useEffect, useState } from "react";
import { UserRound, Loader2 } from "lucide-react";
import toast from "react-hot-toast";

import { projectService } from "@/services/project.service";
import { taskService } from "@/services/task.service";
import { getApiError } from "@/utils/api-error";

import type { Task } from "@/types/task";
import type { ProjectMember } from "@/types/project";

export default function TaskAssignment({
  task,
  onUpdate,
}: {
  task: Task;
  onUpdate: (task: Task) => void;
}) {
  const [members, setMembers] =
    useState<ProjectMember[]>([]);

  const [selected, setSelected] = useState(
    task.assigned_to?.toString() || ""
  );

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function loadMembers() {
      setLoading(true);
      setError("");

      try {
        const response =
          await projectService.getMembers(task.project_id);

        if (!cancelled) setMembers(response);
      } catch (err) {
        if (!cancelled) setError(getApiError(err));
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadMembers();

    return () => {
      cancelled = true;
    };
  }, [task.project_id]);

  const currentMember = members.find(
    (member) => member.user_id === task.assigned_to
  );

  const locked =
    task.status === "in_review" ||
    task.status === "completed";

  async function assignDeveloper() {
    if (!selected || saving || locked) return;

    setSaving(true);

    try {
      const updated = await taskService.assignTask(
        task.id,
        Number(selected)
      );

      onUpdate(updated);
      toast.success("Developer assigned successfully.");
    } catch (err) {
      toast.error(getApiError(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="bg-white border border-slate-200
      rounded-xl p-5 space-y-4 shadow-sm">

      <div className="flex items-center gap-2">
        <UserRound className="text-blue-600" />
        <h2 className="text-lg font-semibold">
          Developer Assignment
        </h2>
      </div>

      <div className="bg-slate-50 rounded-lg p-4">
        <p className="text-sm text-slate-500">
          Assigned Developer
        </p>

        <p className="font-semibold mt-1">
          {currentMember?.full_name ||
            (task.assigned_to
              ? `Developer #${task.assigned_to}`
              : "Not assigned")}
        </p>

        <p className="text-sm text-slate-500">
          {currentMember?.email}
        </p>
      </div>

      {error && (
        <p role="alert" className="text-sm text-red-600">
          {error}
        </p>
      )}

      {locked ? (
        <p className="text-sm text-slate-500">
          Assignment cannot be changed while the task
          is in review or completed.
        </p>
      ) : (
        <>
          <select
            aria-label="Select developer"
            value={selected}
            disabled={loading || saving || !!error}
            onChange={(e) => setSelected(e.target.value)}
            className="w-full border border-slate-300
              rounded-lg px-3 py-2.5"
          >
            <option value="">
              {loading
                ? "Loading developers..."
                : "Select developer"}
            </option>

            {members
              .filter((member) => member.is_active)
              .map((member) => (
                <option
                  key={member.user_id}
                  value={member.user_id}
                >
                  {member.full_name ||
                    `Developer #${member.user_id}`}
                </option>
              ))}
          </select>

          <button
            onClick={assignDeveloper}
            disabled={
              saving ||
              loading ||
              !!error ||
              !selected ||
              Number(selected) === task.assigned_to
            }
            className="bg-blue-600 text-white
              rounded-lg px-4 py-2.5 flex items-center
              gap-2 disabled:opacity-50"
          >
            {saving && (
              <Loader2 size={17}
                className="animate-spin" />
            )}

            Assign Developer
          </button>
        </>
      )}
    </section>
  );
}
