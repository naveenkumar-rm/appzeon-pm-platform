
"use client";

import { useState } from "react";

import {
  PlayCircle,
  Send,
  Loader2,
  CheckCircle2,
  Clock,
} from "lucide-react";

import toast from "react-hot-toast";

import { taskService } from "@/services/task.service";
import { getApiError } from "@/utils/api-error";

import TaskProgress from "./TaskProgress";

import type { Task, TaskStatus } from "@/types/task";

export default function DeveloperWorkflow({
  task,
  onUpdate,
}: {
  task: Task;
  onUpdate: (task: Task) => void;
}) {
  const [progress, setProgress] = useState(task.progress);
  const [saving, setSaving] = useState(false);

  async function changeStatus(status: TaskStatus) {
    if (saving) return;

    setSaving(true);

    try {
      const updated = await taskService.updateStatus(
        task.id,
        status
      );

      onUpdate(updated);

      toast.success(
        status === "in_review"
          ? "Task submitted for review."
          : "Task started successfully."
      );
    } catch (err) {
      toast.error(getApiError(err));
    } finally {
      setSaving(false);
    }
  }

  async function saveProgress() {
    if (saving) return;

    setSaving(true);

    try {
      const updated = await taskService.updateProgress(
        task.id,
        progress
      );

      onUpdate(updated);
      toast.success("Progress updated successfully.");
    } catch (err) {
      toast.error(getApiError(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="bg-white border border-slate-200
      rounded-xl p-5 shadow-sm space-y-5">

      <h2 className="text-lg font-semibold">
        Task Workflow
      </h2>

      <TaskProgress progress={task.progress} />

      {task.status === "pending" && (
        <>
          <p className="text-sm text-slate-500">
            Start this task when you are ready to work.
          </p>

          <button
            disabled={saving}
            onClick={() => changeStatus("in_progress")}
            className="bg-blue-600 text-white rounded-lg
              px-4 py-2.5 flex items-center gap-2
              disabled:opacity-50"
          >
            {saving
              ? <Loader2 size={18} className="animate-spin" />
              : <PlayCircle size={18} />}

            Start Task
          </button>
        </>
      )}

      {task.status === "in_progress" && (
        <>
          <div>
            <label
              htmlFor="task-progress-slider"
              className="text-sm font-medium"
            >
              Update Progress: {progress}%
            </label>

            <input
              id="task-progress-slider"
              type="range"
              min={0}
              max={100}
              step={1}
              value={progress}
              disabled={saving}
              onChange={(e) =>
                setProgress(Number(e.target.value))
              }
              className="w-full mt-4 accent-blue-600"
            />

            <div className="flex justify-between
              text-xs text-slate-400">
              <span>0%</span>
              <span>100%</span>
            </div>
          </div>

          <button
            onClick={saveProgress}
            disabled={
              saving || progress === task.progress
            }
            className="bg-blue-600 text-white rounded-lg
              px-4 py-2.5 disabled:opacity-50"
          >
            {saving ? "Saving..." : "Save Progress"}
          </button>

          <div className="border-t border-slate-200 pt-4">
            <p className="text-sm text-slate-500 mb-3">
              Save your progress at 100% before
              submitting the task for review.
            </p>

            <button
              disabled={
                saving ||
                task.progress !== 100 ||
                progress !== task.progress
              }
              onClick={() => {
                if (window.confirm(
                  "Submit this task for manager review?"
                )) {
                  changeStatus("in_review");
                }
              }}
              className="bg-violet-600 text-white
                rounded-lg px-4 py-2.5 flex
                items-center gap-2 disabled:opacity-50"
            >
              <Send size={17} />
              Submit for Review
            </button>
          </div>
        </>
      )}

      {task.status === "in_review" && (
        <div className="bg-violet-50 text-violet-700
          rounded-lg p-4 flex items-center gap-3">
          <Clock size={22} />
          <div>
            <p className="font-semibold">
              Awaiting Review
            </p>
            <p className="text-sm mt-1">
              Your manager will review the submitted task.
            </p>
          </div>
        </div>
      )}

      {task.status === "completed" && (
        <div className="bg-green-50 text-green-700
          rounded-lg p-4 flex items-center gap-3">
          <CheckCircle2 size={24} />
          <div>
            <p className="font-semibold">
              Task Completed
            </p>
            <p className="text-sm mt-1">
              Your work has been approved.
            </p>
          </div>
        </div>
      )}
    </section>
  );
}
