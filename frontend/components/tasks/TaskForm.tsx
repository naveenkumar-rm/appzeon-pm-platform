
"use client";

import {
  useState,
  useEffect,
  type FormEvent,
} from "react";

import { X, Loader2 } from "lucide-react";
import toast from "react-hot-toast";

import { taskService } from "@/services/task.service";
import { projectService } from "@/services/project.service";
import { getProjectOptions } from "@/services/project-options";
import { getApiError } from "@/utils/api-error";

import type {
  Task,
  TaskPriority,
} from "@/types/task";

import type {
  Project,
  ProjectMember,
} from "@/types/project";

export default function TaskForm({
  task,
  onClose,
  onSuccess,
}: {
  task?: Task;
  onClose: () => void;
  onSuccess: () => void;
}) {
  const [title, setTitle] = useState(
    task?.title || ""
  );

  const [description, setDescription] = useState(
    task?.description || ""
  );

  const [projectId, setProjectId] = useState(
    task?.project_id?.toString() || ""
  );

  const [developerId, setDeveloperId] = useState(
    task?.assigned_to?.toString() || ""
  );

  const [priority, setPriority] =
    useState<TaskPriority>(
      task?.priority || "medium"
    );

  const [startDate, setStartDate] = useState(
    task?.start_date || ""
  );

  const [deadline, setDeadline] = useState(
    task?.deadline || ""
  );

  const [projects, setProjects] =
    useState<Project[]>([]);

  const [members, setMembers] =
    useState<ProjectMember[]>([]);

  const [loadingProjects, setLoadingProjects] =
    useState(!task);

  const [loadingMembers, setLoadingMembers] =
    useState(false);

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [optionsError, setOptionsError] = useState("");

  useEffect(() => {
    if (task) return;

    let cancelled = false;

    async function loadProjects() {
      try {
        const response = await getProjectOptions();

        if (!cancelled) setProjects(response);
      } catch (err) {
        if (!cancelled) {
          setOptionsError(getApiError(err));
        }
      } finally {
        if (!cancelled) setLoadingProjects(false);
      }
    }

    loadProjects();

    return () => {
      cancelled = true;
    };
  }, [task]);

  useEffect(() => {
    if (task || !projectId) return;

    let cancelled = false;

    async function loadMembers() {
      setLoadingMembers(true);
      setOptionsError("");
      setMembers([]);

      try {
        const response =
          await projectService.getMembers(
            Number(projectId)
          );

        if (!cancelled) {
          setMembers(
            response.filter(
              (member) => member.is_active === true
            )
          );
        }
      } catch (err) {
        if (!cancelled) {
          setOptionsError(getApiError(err));
        }
      } finally {
        if (!cancelled) setLoadingMembers(false);
      }
    }

    loadMembers();

    return () => {
      cancelled = true;
    };
  }, [projectId, task]);

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();
    setError("");

    if (title.trim().length < 3) {
      setError("Title must contain at least 3 characters.");
      return;
    }

    if (!task && !projectId) {
      setError("Please select a project.");
      return;
    }

    if (
      startDate &&
      deadline &&
      deadline < startDate
    ) {
      setError("Deadline cannot be before the start date.");
      return;
    }

    setSaving(true);

    try {
      const data = {
        title: title.trim(),
        description: description.trim() || null,
        priority,
        start_date: startDate || null,
        deadline: deadline || null,
      };

      if (task) {
        await taskService.updateTask(task.id, data);
      } else {
        await taskService.createTask({
          ...data,
          project_id: Number(projectId),
          assigned_to: developerId
            ? Number(developerId)
            : null,
        });
      }

      toast.success(
        task
          ? "Task updated successfully."
          : "Task created successfully."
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

  const labelClass =
    "block text-sm font-medium mb-2";

  return (
    <div className="fixed inset-0 z-[60]
      bg-black/50 flex items-center
      justify-center p-4">

      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="task-form-title"
        className="bg-white rounded-xl shadow-xl
          w-full max-w-2xl max-h-[90vh]
          overflow-y-auto"
      >
        <div className="flex items-center
          justify-between border-b
          border-slate-200 p-5">

          <h2
            id="task-form-title"
            className="text-xl font-semibold"
          >
            {task ? "Edit Task" : "Create Task"}
          </h2>

          <button
            onClick={onClose}
            disabled={saving}
            aria-label="Close task form"
          >
            <X size={22} />
          </button>
        </div>

        <form
          onSubmit={handleSubmit}
          className="p-5 space-y-4"
        >
          {(error || optionsError) && (
            <div
              role="alert"
              className="bg-red-50 text-red-700
                rounded-lg p-3 text-sm"
            >
              {error || optionsError}
            </div>
          )}

          <div>
            <label htmlFor="task-title"
              className={labelClass}>
              Task Title
            </label>

            <input
              id="task-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
              minLength={3}
              maxLength={200}
              placeholder="Enter task title"
              className={inputClass}
            />
          </div>

          <div>
            <label htmlFor="task-description"
              className={labelClass}>
              Description
            </label>

            <textarea
              id="task-description"
              value={description}
              onChange={(e) =>
                setDescription(e.target.value)
              }
              rows={4}
              maxLength={5000}
              placeholder="Describe the task..."
              className={inputClass}
            />
          </div>

          {!task && (
            <>
              <div>
                <label htmlFor="task-project"
                  className={labelClass}>
                  Project
                </label>

                <select
                  id="task-project"
                  value={projectId}
                  required
                  disabled={loadingProjects}
                  onChange={(e) => {
                    setProjectId(e.target.value);
                    setDeveloperId("");
                    setMembers([]);
                    setOptionsError("");
                    setLoadingMembers(!!e.target.value);
                  }}
                  className={inputClass}
                >
                  <option value="">
                    {loadingProjects
                      ? "Loading projects..."
                      : "Select project"}
                  </option>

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

              <div>
                <label htmlFor="task-developer"
                  className={labelClass}>
                  Assign Developer
                </label>

                <select
                  id="task-developer"
                  value={developerId}
                  disabled={!projectId || loadingMembers}
                  onChange={(e) =>
                    setDeveloperId(e.target.value)
                  }
                  className={inputClass}
                >
                  <option value="">
                    {loadingMembers
                      ? "Loading developers..."
                      : "Not assigned"}
                  </option>

                  {members.map((member) => (
                    <option
                      key={member.user_id}
                      value={member.user_id}
                    >
                      {member.full_name ||
                        `Developer #${member.user_id}`}
                    </option>
                  ))}
                </select>
              </div>
            </>
          )}

          <div>
            <label htmlFor="task-priority"
              className={labelClass}>
              Priority
            </label>

            <select
              id="task-priority"
              value={priority}
              onChange={(e) =>
                setPriority(
                  e.target.value as TaskPriority
                )
              }
              className={inputClass}
            >
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
              <option value="critical">Critical</option>
            </select>
          </div>

          <div className="grid grid-cols-1
            sm:grid-cols-2 gap-4">

            <div>
              <label htmlFor="task-start"
                className={labelClass}>
                Start Date
              </label>

              <input
                id="task-start"
                type="date"
                value={startDate}
                onChange={(e) =>
                  setStartDate(e.target.value)
                }
                className={inputClass}
              />
            </div>

            <div>
              <label htmlFor="task-deadline"
                className={labelClass}>
                Due Date
              </label>

              <input
                id="task-deadline"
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
              disabled={
                saving ||
                loadingProjects ||
                loadingMembers ||
                !!optionsError
              }
              className="bg-blue-600 text-white
                rounded-lg px-4 py-2.5 flex
                items-center gap-2 disabled:opacity-50"
            >
              {saving && (
                <Loader2
                  size={17}
                  className="animate-spin"
                />
              )}

              {saving
                ? "Saving..."
                : task
                  ? "Save Changes"
                  : "Create Task"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
