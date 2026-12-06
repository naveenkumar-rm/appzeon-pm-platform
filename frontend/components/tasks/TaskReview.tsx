
"use client";

import { useState } from "react";

import {
  ClipboardCheck,
  CheckCircle2,
  XCircle,
  Loader2,
} from "lucide-react";

import toast from "react-hot-toast";

import { taskService } from "@/services/task.service";
import { getApiError } from "@/utils/api-error";

import type { Task } from "@/types/task";

export default function TaskReview({
  task,
  onUpdate,
}: {
  task: Task;
  onUpdate: (task: Task) => void;
}) {
  const [feedback, setFeedback] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function review(approved: boolean) {
    if (saving) return;

    setError("");

    if (!approved && !feedback.trim()) {
      setError("Feedback is required when rejecting a task.");
      return;
    }

    if (!window.confirm(
      approved
        ? "Approve and complete this task?"
        : "Reject this task and return it to the developer?"
    )) return;

    setSaving(true);

    try {
      const updated = await taskService.reviewTask(
        task.id,
        {
          approved,
          feedback: feedback.trim() || undefined,
        }
      );

      onUpdate(updated);
      setFeedback("");

      toast.success(
        approved
          ? "Task approved successfully."
          : "Task returned to developer."
      );
    } catch (err) {
      setError(getApiError(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="bg-white border border-slate-200
      rounded-xl p-5 shadow-sm space-y-4">

      <div className="flex items-center gap-2">
        <ClipboardCheck className="text-violet-600" />

        <h2 className="text-lg font-semibold">
          Task Review
        </h2>
      </div>

      {task.status === "in_review" ? (
        <>
          <div className="bg-violet-50 text-violet-700
            rounded-lg p-3 text-sm">
            This task has been submitted and is ready
            for your review.
          </div>

          {error && (
            <p role="alert" className="text-red-600 text-sm">
              {error}
            </p>
          )}

          <div>
            <label
              htmlFor="review-feedback"
              className="block text-sm font-medium mb-2"
            >
              Review Feedback
            </label>

            <textarea
              id="review-feedback"
              value={feedback}
              onChange={(e) => setFeedback(e.target.value)}
              disabled={saving}
              rows={4}
              maxLength={2000}
              placeholder="Enter your review feedback..."
              className="w-full border border-slate-300
                rounded-lg p-3 outline-none
                focus:ring-2 focus:ring-blue-500"
            />

            <p className="text-xs text-slate-500 mt-1">
              Feedback is mandatory when rejecting a task.
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              onClick={() => review(true)}
              disabled={saving}
              className="bg-green-600 text-white rounded-lg
                px-4 py-2.5 flex items-center gap-2
                disabled:opacity-50"
            >
              {saving
                ? <Loader2 size={18} className="animate-spin" />
                : <CheckCircle2 size={18} />}

              Approve Task
            </button>

            <button
              onClick={() => review(false)}
              disabled={saving}
              className="bg-red-600 text-white rounded-lg
                px-4 py-2.5 flex items-center gap-2
                disabled:opacity-50"
            >
              <XCircle size={18} />
              Reject Task
            </button>
          </div>
        </>
      ) : task.status === "completed" ? (
        <div className="bg-green-50 text-green-700
          rounded-lg p-4 flex items-center gap-2">
          <CheckCircle2 size={20} />
          Task approved and completed.
        </div>
      ) : (
        <p className="text-sm text-slate-500">
          Review actions will become available when
          the developer submits this task.
        </p>
      )}
    </section>
  );
}
