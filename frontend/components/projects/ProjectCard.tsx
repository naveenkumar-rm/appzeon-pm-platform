
"use client";

import Link from "next/link";

import {
  FolderKanban,
  CalendarDays,
  Pencil,
  Trash2,
  ArrowRight,
  AlertTriangle,
} from "lucide-react";

import StatusBadge from "@/components/ui/StatusBadge";
import type { Project } from "@/types/project";
import { formatDate, isOverdue } from "@/utils/date";

export default function ProjectCard({
  project,
  isAdmin,
  onEdit,
  onDelete,
}: {
  project: Project;
  isAdmin: boolean;
  onEdit: (project: Project) => void;
  onDelete: (project: Project) => void;
}) {
  return (
    <article className="bg-white border border-slate-200
      rounded-xl p-5 shadow-sm flex flex-col
      hover:shadow-md transition">

      <div className="flex items-center justify-between gap-2">
        <div className="bg-blue-100 text-blue-600
          rounded-xl p-3">
          <FolderKanban size={24} />
        </div>

        <StatusBadge value={project.status} />
      </div>

      <h2 className="mt-4 text-lg font-semibold break-words">
        {project.name}
      </h2>

      <p className="mt-2 text-sm text-slate-500
        line-clamp-3 min-h-[60px] break-words">
        {project.description || "No description provided."}
      </p>

      <div className="mt-4 space-y-3 text-sm">
        <div className="flex items-center gap-2 text-slate-600">
          <CalendarDays size={16} />
          Start: {formatDate(project.start_date)}
        </div>

        <div className="flex items-center gap-2 text-slate-600">
          <CalendarDays size={16} />
          Deadline: {formatDate(project.deadline)}
        </div>

        {isOverdue(project.deadline, project.status) && (
          <div className="flex items-center gap-2 text-red-600">
            <AlertTriangle size={16} />
            Overdue
          </div>
        )}
      </div>

      <div className="mt-auto pt-5">
        <div className="flex items-center justify-between
          border-t border-slate-100 pt-4 gap-2">

          <Link
            href={`/dashboard/projects/${project.id}`}
            className="flex items-center gap-2
              text-sm font-medium text-blue-600"
          >
            View Details
            <ArrowRight size={16} />
          </Link>

          {isAdmin && (
            <div className="flex items-center gap-1">
              <button
                onClick={() => onEdit(project)}
                aria-label={`Edit ${project.name}`}
                title="Edit project"
                className="p-2 rounded-lg
                  text-blue-600 hover:bg-blue-50"
              >
                <Pencil size={17} />
              </button>

              <button
                onClick={() => onDelete(project)}
                aria-label={`Delete ${project.name}`}
                title="Delete project"
                className="p-2 rounded-lg
                  text-red-600 hover:bg-red-50"
              >
                <Trash2 size={17} />
              </button>
            </div>
          )}
        </div>
      </div>
    </article>
  );
}
