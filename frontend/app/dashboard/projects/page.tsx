
"use client";

import {
  useState,
  useEffect,
  useCallback,
} from "react";

import {
  Plus,
  Search,
  FolderKanban,
  Loader2,
  RefreshCw,
} from "lucide-react";

import toast from "react-hot-toast";

import { useAuth } from "@/context/AuthContext";
import { projectService } from "@/services/project.service";
import { getApiError } from "@/utils/api-error";

import ProjectForm from "@/components/projects/ProjectForm";
import ProjectCard from "@/components/projects/ProjectCard";
import Pagination from "@/components/ui/Pagination";

import type {
  Project,
  ProjectStatus,
  ProjectListResponse,
} from "@/types/project";

export default function ProjectsPage() {
  const { user } = useAuth();
  const isAdmin = user?.role === "admin";

  const [data, setData] =
    useState<ProjectListResponse | null>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] =
    useState("");

  const [status, setStatus] =
    useState<ProjectStatus | "">("");

  const [page, setPage] = useState(1);
  const [formOpen, setFormOpen] = useState(false);

  const [editingProject, setEditingProject] =
    useState<Project | undefined>();

  const [deleting, setDeleting] = useState(false);

  const pageSize = 9;

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search.trim());
      setPage(1);
    }, 350);

    return () => clearTimeout(timer);
  }, [search]);

  const loadProjects = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await projectService.getProjects({
        page,
        page_size: pageSize,
        search: debouncedSearch || undefined,
        status: status || undefined,
      });

      if (
        page > Math.max(response.total_pages, 1)
      ) {
        setPage(Math.max(response.total_pages, 1));
        return;
      }

      setData(response);
    } catch (err) {
      setError(getApiError(err));
    } finally {
      setLoading(false);
    }
  }, [page, debouncedSearch, status]);


useEffect(() => {
  let cancelled = false;

  projectService.getProjects({
    page,
    page_size: pageSize,
    search: debouncedSearch || undefined,
    status: status || undefined,
  })
    .then((response) => {
      if (cancelled) return;

      if (page > Math.max(response.total_pages, 1)) {
        setPage(Math.max(response.total_pages, 1));
        return;
      }

      setData(response);
      setError("");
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
}, [page, pageSize, debouncedSearch, status]);


  async function deleteProject(project: Project) {
    if (deleting) return;

    const confirmed = window.confirm(
      `Delete "${project.name}"? This permanently removes ` +
      "the project and its associated tasks and comments. " +
      "This action cannot be undone."
    );

    if (!confirmed) return;

    setDeleting(true);

    try {
      await projectService.deleteProject(project.id);
      toast.success("Project deleted successfully.");
      await loadProjects();
    } catch (err) {
      toast.error(getApiError(err));
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="space-y-6">

      <div className="flex flex-wrap items-center
        justify-between gap-4">

        <div>
          <h1 className="text-2xl sm:text-3xl font-bold">
            {isAdmin ? "Project Management" : "My Projects"}
          </h1>

          <p className="mt-2 text-slate-500">
            {isAdmin
              ? "Create and manage organization projects."
              : "View your assigned projects and deadlines."}
          </p>
        </div>

        {isAdmin && (
          <button
            onClick={() => {
              setEditingProject(undefined);
              setFormOpen(true);
            }}
            className="bg-blue-600 text-white
              rounded-lg px-4 py-2.5 flex
              items-center gap-2 hover:bg-blue-700"
          >
            <Plus size={19} />
            Create Project
          </button>
        )}
      </div>

      <div className="bg-white border border-slate-200
        rounded-xl p-4 flex flex-wrap gap-3">

        <div className="relative flex-1 min-w-[200px]">
          <Search size={18}
            className="absolute left-3 top-3
              text-slate-400" />

          <input
            aria-label="Search projects"
            placeholder="Search projects..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full border border-slate-300
              rounded-lg pl-10 pr-3 py-2.5
              outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        <select
          aria-label="Filter project status"
          value={status}
          onChange={(e) => {
            setStatus(e.target.value as ProjectStatus | "");
            setPage(1);
          }}
          className="border border-slate-300
            rounded-lg px-3 py-2.5"
        >
          <option value="">All Statuses</option>
          <option value="planned">Planned</option>
          <option value="in_progress">In Progress</option>
          <option value="completed">Completed</option>
          <option value="on_hold">On Hold</option>
        </select>

        <button
          onClick={loadProjects}
          aria-label="Refresh projects"
          className="border border-slate-300
            rounded-lg p-3 hover:bg-slate-50"
        >
          <RefreshCw size={18} />
        </button>
      </div>

      {loading ? (
        <div className="py-20 flex items-center
          justify-center gap-3 text-slate-500">
          <Loader2 className="animate-spin text-blue-600" />
          Loading projects...
        </div>
      ) : error ? (
        <div className="bg-white rounded-xl
          border border-red-200 p-10 text-center">
          <p role="alert" className="text-red-600">
            {error}
          </p>

          <button
            onClick={loadProjects}
            className="mt-4 text-blue-600"
          >
            Try Again
          </button>
        </div>
      ) : !data || data.items.length === 0 ? (
        <div className="bg-white rounded-xl
          border border-slate-200 py-20
          text-center text-slate-500">

          <FolderKanban size={42}
            className="mx-auto mb-4 text-slate-300" />

          No projects found.
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1
            md:grid-cols-2 xl:grid-cols-3 gap-5">

            {data.items.map((project) => (
              <ProjectCard
                key={project.id}
                project={project}
                isAdmin={isAdmin}
                onEdit={(selected) => {
                  setEditingProject(selected);
                  setFormOpen(true);
                }}
                onDelete={deleteProject}
              />
            ))}
          </div>

          <div className="bg-white rounded-xl
            border border-slate-200">

            <Pagination
              page={page}
              totalPages={data.total_pages}
              total={data.total}
              pageSize={pageSize}
              onPageChange={setPage}
            />
          </div>
        </>
      )}

      {formOpen && isAdmin && (
        <ProjectForm
          project={editingProject}
          onClose={() => {
            setFormOpen(false);
            setEditingProject(undefined);
          }}
          onSuccess={loadProjects}
        />
      )}
    </div>
  );
}
