
"use client";

import {
  useEffect,
  useState,
  type FormEvent,
} from "react";

import { X, Loader2 } from "lucide-react";
import toast from "react-hot-toast";

import { projectService } from "@/services/project.service";
import { userService } from "@/services/user.service";
import { getApiError } from "@/utils/api-error";

import type { User } from "@/types/auth";
import type {
  Project,
  ProjectStatus,
} from "@/types/project";

export default function ProjectForm({
  project,
  onClose,
  onSuccess,
}: {
  project?: Project;
  onClose: () => void;
  onSuccess: () => void;
}) {
  const [name, setName] = useState(
    project?.name || ""
  );

  const [description, setDescription] = useState(
    project?.description || ""
  );

  const [status, setStatus] = useState<ProjectStatus>(
    project?.status || "planned"
  );

  const [managerId, setManagerId] = useState(
    project?.manager_id?.toString() || ""
  );

  const [startDate, setStartDate] = useState(
    project?.start_date || ""
  );

  const [deadline, setDeadline] = useState(
    project?.deadline || ""
  );

  const [managers, setManagers] = useState<User[]>([]);
  const [loadingManagers, setLoadingManagers] =
    useState(!project);

  const [managerError, setManagerError] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (project) return;

    async function loadManagers() {
      try {
        const first = await userService.getUsers({
          role: "project_manager",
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
            role: "project_manager",
            is_active: true,
            page,
            page_size: 100,
          });

          results.push(...response.items);
        }

        setManagers(results);
      } catch (err) {
        setManagerError(getApiError(err));
      } finally {
        setLoadingManagers(false);
      }
    }

    loadManagers();
  }, [project]);

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();
    setError("");

    if (name.trim().length < 3) {
      setError("Project name must contain at least 3 characters.");
      return;
    }

    if (startDate && deadline && deadline < startDate) {
      setError("Deadline cannot be before the start date.");
      return;
    }

    setSaving(true);

    try {
      const data = {
        name: name.trim(),
        description: description.trim() || null,
        status,
        start_date: startDate || null,
        deadline: deadline || null,
      };

      if (project) {
        await projectService.updateProject(
          project.id,
          data
        );
      } else {
        await projectService.createProject({
          ...data,
          manager_id: managerId
            ? Number(managerId)
            : null,
        });
      }

      toast.success(
        project
          ? "Project updated successfully."
          : "Project created successfully."
      );

      onSuccess();
      onClose();
    } catch (err) {
      setError(getApiError(err));
    } finally {
      setSaving(false);
    }
  }

  const inputClass =
    "w-full border border-slate-300 rounded-lg " +
    "px-3 py-2.5 outline-none focus:ring-2 " +
    "focus:ring-blue-500";

  return (
    <div className="fixed inset-0 z-[60]
      bg-black/50 flex items-center
      justify-center p-4">

      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="project-form-title"
        className="bg-white rounded-xl shadow-xl
          w-full max-w-2xl max-h-[90vh] overflow-y-auto"
      >
        <div className="flex items-center justify-between
          border-b border-slate-200 p-5">

          <h2
            id="project-form-title"
            className="text-xl font-semibold"
          >
            {project ? "Edit Project" : "Create Project"}
          </h2>

          <button
            onClick={onClose}
            disabled={saving}
            aria-label="Close project form"
          >
            <X size={22} />
          </button>
        </div>

        <form
          onSubmit={handleSubmit}
          className="p-5 space-y-5"
        >
          {error && (
            <div role="alert"
              className="bg-red-50 text-red-700
                p-3 rounded-lg text-sm">
              {error}
            </div>
          )}

          <div>
            <label htmlFor="project-name"
              className="block text-sm font-medium mb-2">
              Project Name
            </label>

            <input
              id="project-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Enter project name"
              required
              minLength={3}
              maxLength={200}
              className={inputClass}
            />
          </div>

          <div>
            <label htmlFor="project-description"
              className="block text-sm font-medium mb-2">
              Description
            </label>

            <textarea
              id="project-description"
              value={description}
              onChange={(e) =>
                setDescription(e.target.value)
              }
              rows={4}
              maxLength={5000}
              placeholder="Describe the project..."
              className={inputClass}
            />
          </div>

          <div>
            <label htmlFor="project-status"
              className="block text-sm font-medium mb-2">
              Status
            </label>

            <select
              id="project-status"
              value={status}
              onChange={(e) =>
                setStatus(e.target.value as ProjectStatus)
              }
              className={inputClass}
            >
              <option value="planned">Planned</option>
              <option value="in_progress">In Progress</option>
              <option value="completed">Completed</option>
              <option value="on_hold">On Hold</option>
            </select>
          </div>

          {!project && (
            <div>
              <label htmlFor="project-manager"
                className="block text-sm font-medium mb-2">
                Project Manager
              </label>

              <select
                id="project-manager"
                value={managerId}
                disabled={loadingManagers || !!managerError}
                onChange={(e) =>
                  setManagerId(e.target.value)
                }
                className={inputClass}
              >
                <option value="">
                  {loadingManagers
                    ? "Loading managers..."
                    : "Not assigned"}
                </option>

                {managers.map((manager) => (
                  <option
                    key={manager.id}
                    value={manager.id}
                  >
                    {manager.full_name}
                  </option>
                ))}
              </select>

              {managerError && (
                <p className="text-sm text-red-600 mt-2">
                  {managerError}
                </p>
              )}
            </div>
          )}

          <div className="grid grid-cols-1
            sm:grid-cols-2 gap-4">

            <div>
              <label htmlFor="project-start"
                className="block text-sm font-medium mb-2">
                Start Date
              </label>

              <input
                id="project-start"
                type="date"
                value={startDate}
                onChange={(e) =>
                  setStartDate(e.target.value)
                }
                className={inputClass}
              />
            </div>

            <div>
              <label htmlFor="project-deadline"
                className="block text-sm font-medium mb-2">
                Deadline
              </label>

              <input
                id="project-deadline"
                type="date"
                value={deadline}
                min={startDate || undefined}
                onChange={(e) =>
                  setDeadline(e.target.value)
                }
                className={inputClass}
              />
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-4">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="border border-slate-300
                rounded-lg px-4 py-2.5"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={saving || loadingManagers}
              className="bg-blue-600 text-white
                rounded-lg px-4 py-2.5 flex
                items-center gap-2 disabled:opacity-50"
            >
              {saving && (
                <Loader2 size={18}
                  className="animate-spin" />
              )}

              {saving
                ? "Saving..."
                : project
                  ? "Save Changes"
                  : "Create Project"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
