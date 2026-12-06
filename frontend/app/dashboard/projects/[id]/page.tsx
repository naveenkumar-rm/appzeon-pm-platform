
"use client";

import {
  useState,
  useEffect,
  useCallback,
} from "react";

import Link from "next/link";
import { useParams } from "next/navigation";

import {
  ArrowLeft,
  FolderKanban,
  CalendarDays,
  Loader2,
  Pencil,
  AlertTriangle,
  UserRound,
} from "lucide-react";

import { useAuth } from "@/context/AuthContext";
import { projectService } from "@/services/project.service";

import { getApiError } from "@/utils/api-error";
import { formatDate, isOverdue } from "@/utils/date";

import StatusBadge from "@/components/ui/StatusBadge";
import ProjectForm from "@/components/projects/ProjectForm";
import ProjectTeam from "@/components/projects/ProjectTeam";
import ManagerAssignment from "@/components/projects/ManagerAssignment";

import type {
  Project,
  ProjectMember,
} from "@/types/project";

export default function ProjectDetailsPage() {
  const params = useParams<{ id: string }>();

  return (
    <ProjectDetails
      key={params.id}
      projectId={Number(params.id)}
    />
  );
}

function ProjectDetails({
  projectId,
}: {
  projectId: number;
}) {
  const { user } = useAuth();

  const isAdmin = user?.role === "admin";
  const canViewTeam =
    isAdmin || user?.role === "project_manager";

  const [project, setProject] =
    useState<Project | null>(null);

  const [members, setMembers] =
    useState<ProjectMember[]>([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [teamError, setTeamError] = useState("");
  const [editing, setEditing] = useState(false);

  const loadProject = useCallback(async () => {
    setError("");
    setTeamError("");

    try {
      if (
        !Number.isInteger(projectId) ||
        projectId <= 0 ||
        projectId > 2147483647
      ) {
        throw new Error("Invalid project ID");
      }

      const response =
        await projectService.getProject(projectId);

      setProject(response);

      if (canViewTeam) {
        try {
          const team =
            await projectService.getMembers(projectId);

          setMembers(team);
        } catch (err) {
          setTeamError(getApiError(err));
        }
      }
    } catch (err) {
      setProject(null);

      setError(
        getApiError(
          err,
          "Project not found or unavailable."
        )
      );
    } finally {
      setLoading(false);
    }
  }, [projectId, canViewTeam]);


useEffect(() => {
  let cancelled = false;

  async function fetchProject() {
    try {
      if (
        !Number.isInteger(projectId) ||
        projectId <= 0 ||
        projectId > 2147483647
      ) {
        throw new Error("Invalid project ID");
      }

      const response =
        await projectService.getProject(projectId);

      if (cancelled) return;

      setProject(response);
      setError("");
      setTeamError("");
      setMembers([]);

      if (canViewTeam) {
        try {
          const team =
            await projectService.getMembers(projectId);

          if (!cancelled) {
            setMembers(team);
          }
        } catch (err) {
          if (!cancelled) {
            setTeamError(getApiError(err));
          }
        }
      }
    } catch (err) {
      if (!cancelled) {
        setProject(null);
        setError(
          getApiError(
            err,
            "Project not found or unavailable."
          )
        );
      }
    } finally {
      if (!cancelled) {
        setLoading(false);
      }
    }
  }

  fetchProject();

  return () => {
    cancelled = true;
  };
}, [projectId, canViewTeam]);

  if (loading) {
    return (
      <div className="py-24 flex items-center
        justify-center gap-3 text-slate-500">
        <Loader2 className="animate-spin text-blue-600" />
        Loading project...
      </div>
    );
  }

  if (error || !project) {
    return (
      <div className="bg-white border border-red-200
        rounded-xl p-10 text-center">

        <AlertTriangle
          className="mx-auto text-red-500 mb-4"
          size={36}
        />

        <p className="text-red-600">
          {error || "Project not found."}
        </p>

        <Link
          href="/dashboard/projects"
          className="inline-block mt-5 text-blue-600"
        >
          Back to Projects
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">

      <Link
        href="/dashboard/projects"
        className="inline-flex items-center gap-2
          text-sm text-slate-600 hover:text-blue-600"
      >
        <ArrowLeft size={18} />
        Back to Projects
      </Link>

      <section className="bg-white border border-slate-200
        rounded-xl p-6 shadow-sm">

        <div className="flex flex-wrap items-start
          justify-between gap-4">

          <div className="flex items-start gap-4">
            <div className="bg-blue-100 text-blue-600
              rounded-xl p-3">
              <FolderKanban size={28} />
            </div>

            <div>
              <h1 className="text-2xl sm:text-3xl
                font-bold break-words">
                {project.name}
              </h1>

              <div className="mt-2">
                <StatusBadge value={project.status} />
              </div>
            </div>
          </div>

          {isAdmin && (
            <button
              onClick={() => setEditing(true)}
              className="flex items-center gap-2
                border border-slate-300 rounded-lg
                px-4 py-2.5 hover:bg-slate-50"
            >
              <Pencil size={17} />
              Edit Project
            </button>
          )}
        </div>

        <div className="mt-6">
          <h2 className="font-semibold mb-2">
            Description
          </h2>

          <p className="text-slate-600
            whitespace-pre-wrap break-words">
            {project.description ||
              "No description provided."}
          </p>
        </div>

        <div className="grid grid-cols-1
          sm:grid-cols-2 lg:grid-cols-4
          gap-4 mt-6">

          {[
            ["Start Date", project.start_date],
            ["Deadline", project.deadline],
            ["Created Date", project.created_at],
            ["Last Updated", project.updated_at],
          ].map(([label, date]) => (
            <div
              key={label}
              className="bg-slate-50 rounded-lg p-4"
            >
              <CalendarDays
                size={19}
                className="text-blue-600 mb-2"
              />

              <p className="text-sm text-slate-500">
                {label}
              </p>

              <p className="font-semibold mt-1">
                {formatDate(date)}
              </p>
            </div>
          ))}
        </div>

        {isOverdue(project.deadline, project.status) && (
          <div className="mt-5 bg-red-50 text-red-700
            rounded-lg p-3 flex items-center gap-2">
            <AlertTriangle size={18} />
            This project is overdue.
          </div>
        )}
      </section>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">

        <div className="space-y-5">
          {isAdmin ? (
            <ManagerAssignment
  key={`${project.id}-${project.manager_id}`}
  project={project}
  onRefresh={loadProject}
/>
          ) : (
            <section className="bg-white border
              border-slate-200 rounded-xl p-5">

              <div className="flex items-center gap-2">
                <UserRound className="text-blue-600" />

                <h2 className="font-semibold">
                  Project Manager
                </h2>
              </div>

              <p className="mt-4 text-slate-600">
                {project.manager_id === user?.id
                  ? user.full_name
                  : project.manager_id
                    ? `Manager #${project.manager_id}`
                    : "Not assigned"}
              </p>
            </section>
          )}
        </div>

        {canViewTeam && (
          <div className="xl:col-span-2">
            {teamError ? (
              <div className="bg-white border
                border-red-200 rounded-xl p-5">

                <p className="text-red-600">
                  {teamError}
                </p>

                <button
                  onClick={loadProject}
                  className="mt-3 text-blue-600"
                >
                  Try Again
                </button>
              </div>
            ) : (
              <ProjectTeam
                projectId={project.id}
                members={members}
                isAdmin={isAdmin}
                onRefresh={loadProject}
              />
            )}
          </div>
        )}
      </div>

      {editing && isAdmin && (
        <ProjectForm
          project={project}
          onClose={() => setEditing(false)}
          onSuccess={loadProject}
        />
      )}
    </div>
  );
}
