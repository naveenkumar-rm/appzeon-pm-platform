
"use client";

import {
  useEffect,
  useState,
  useCallback,
} from "react";

import {
  UserPlus,
  Search,
  Pencil,
  UserCheck,
  UserX,
  Loader2,
  Users,
  RefreshCw,
} from "lucide-react";

import toast from "react-hot-toast";

import ProtectedRoute from "@/components/layout/ProtectedRoute";
import StatusBadge from "@/components/ui/StatusBadge";
import Pagination from "@/components/ui/Pagination";
import UserForm from "@/components/users/UserForm";

import { userService } from "@/services/user.service";
import { getApiError } from "@/utils/api-error";

import type { User, UserRole } from "@/types/auth";
import type { UserListResponse } from "@/types/user";

function UserManagement() {
  const [data, setData] =
    useState<UserListResponse | null>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] =
    useState("");

  const [role, setRole] =
    useState<UserRole | "">("");

  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);

  const [formOpen, setFormOpen] = useState(false);

  const [editingUser, setEditingUser] =
    useState<User | undefined>();

  const [updatingId, setUpdatingId] =
    useState<number | null>(null);

  const pageSize = 10;

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search.trim());
      setPage(1);
    }, 350);

    return () => clearTimeout(timer);
  }, [search]);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await userService.getUsers({
        page,
        page_size: pageSize,
        search: debouncedSearch || undefined,
        role: role || undefined,
        is_active:
          status === ""
            ? undefined
            : status === "active",
      });

      if (
        response.total_pages > 0 &&
        page > response.total_pages
      ) {
        setPage(response.total_pages);
        return;
      }

      setData(response);
    } catch (err) {
      setError(getApiError(err));
    } finally {
      setLoading(false);
    }
  }, [page, debouncedSearch, role, status]);


useEffect(() => {
  let cancelled = false;

  userService.getUsers({
    page,
    page_size: pageSize,
    search: debouncedSearch || undefined,
    role: role || undefined,
    is_active:
      status === ""
        ? undefined
        : status === "active",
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
}, [page, pageSize, debouncedSearch, role, status]);


  async function toggleStatus(user: User) {
    const action = user.is_active
      ? "deactivate"
      : "activate";

    const confirmed = window.confirm(
      `Are you sure you want to ${action} ${user.full_name}?`
    );

    if (!confirmed) return;

    setUpdatingId(user.id);

    try {
      await userService.updateStatus(
        user.id,
        !user.is_active
      );

      toast.success(
        `User ${action}d successfully.`
      );

      await loadUsers();
    } catch (err) {
      toast.error(getApiError(err));
    } finally {
      setUpdatingId(null);
    }
  }

  return (
    <div className="space-y-6">

      <div className="flex flex-wrap
        items-center justify-between gap-4">

        <div>
          <h1 className="text-2xl sm:text-3xl font-bold">
            User Management
          </h1>

          <p className="mt-2 text-slate-500">
            Register and manage your organization members.
          </p>
        </div>

        <button
          onClick={() => {
            setEditingUser(undefined);
            setFormOpen(true);
          }}
          className="bg-blue-600 text-white
            px-4 py-2.5 rounded-lg flex
            items-center gap-2 hover:bg-blue-700"
        >
          <UserPlus size={18} />
          Add User
        </button>
      </div>

      <div className="bg-white border
        border-slate-200 rounded-xl shadow-sm">

        <div className="p-4 flex flex-wrap
          items-center gap-3 border-b border-slate-200">

          <div className="relative flex-1 min-w-[200px]">
            <Search size={18}
              className="absolute left-3 top-3
                text-slate-400" />

            <input
              aria-label="Search users"
              placeholder="Search name or email..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full border border-slate-300
                rounded-lg pl-10 pr-3 py-2.5
                outline-none focus:ring-2
                focus:ring-blue-500"
            />
          </div>

          <select
            aria-label="Filter by role"
            value={role}
            onChange={(e) => {
              setRole(e.target.value as UserRole | "");
              setPage(1);
            }}
            className="border border-slate-300
              rounded-lg px-3 py-2.5"
          >
            <option value="">All Roles</option>
            <option value="admin">Admin</option>
            <option value="project_manager">
              Project Manager
            </option>
            <option value="developer">
              Developer
            </option>
          </select>

          <select
            aria-label="Filter by status"
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
            className="border border-slate-300
              rounded-lg px-3 py-2.5"
          >
            <option value="">All Statuses</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>

          <button
            onClick={loadUsers}
            aria-label="Refresh users"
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
            Loading users...
          </div>
        ) : error ? (
          <div className="p-10 text-center">
            <p role="alert" className="text-red-600">
              {error}
            </p>

            <button
              onClick={loadUsers}
              className="mt-4 text-blue-600"
            >
              Try Again
            </button>
          </div>
        ) : !data || data.items.length === 0 ? (
          <div className="py-20 text-center text-slate-500">
            <Users size={40}
              className="mx-auto mb-4 text-slate-300" />
            No users found.
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-slate-50 text-slate-600">
                  <tr>
                    {[
                      "Name",
                      "Email",
                      "Role",
                      "Status",
                      "Created Date",
                      "Actions",
                    ].map((heading) => (
                      <th
                        key={heading}
                        className="px-5 py-4 font-semibold
                          whitespace-nowrap"
                      >
                        {heading}
                      </th>
                    ))}
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100">
                  {data.items.map((user) => (
                    <tr
                      key={user.id}
                      className="hover:bg-slate-50"
                    >
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 shrink-0
                            rounded-full bg-blue-100
                            text-blue-700 flex items-center
                            justify-center font-semibold">
                            {user.full_name
                              .charAt(0).toUpperCase()}
                          </div>

                          <span className="font-medium
                            whitespace-nowrap">
                            {user.full_name}
                          </span>
                        </div>
                      </td>

                      <td className="px-5 py-4 text-slate-600">
                        {user.email}
                      </td>

                      <td className="px-5 py-4">
                        <StatusBadge value={user.role} />
                      </td>

                      <td className="px-5 py-4">
                        <StatusBadge
                          value={
                            user.is_active
                              ? "active"
                              : "inactive"
                          }
                        />
                      </td>

                      <td className="px-5 py-4 whitespace-nowrap">
                        {new Date(
                          user.created_at
                        ).toLocaleDateString("en-IN")}
                      </td>

                      <td className="px-5 py-4">
                        {user.role === "admin" ? (
                          <span className="text-xs text-slate-400">
                            Protected
                          </span>
                        ) : (
                          <div className="flex items-center gap-2">
                            <button
                              title="Edit user"
                              aria-label={`Edit ${user.full_name}`}
                              onClick={() => {
                                setEditingUser(user);
                                setFormOpen(true);
                              }}
                              className="p-2 rounded-lg
                                text-blue-600 hover:bg-blue-50"
                            >
                              <Pencil size={17} />
                            </button>

                            <button
                              disabled={updatingId !== null}
                              title={
                                user.is_active
                                  ? "Deactivate user"
                                  : "Activate user"
                              }
                              aria-label={
                                `${user.is_active
                                  ? "Deactivate"
                                  : "Activate"} ${user.full_name}`
                              }
                              onClick={() => toggleStatus(user)}
                              className={`p-2 rounded-lg
                                disabled:opacity-50 ${
                                  user.is_active
                                    ? "text-red-600 hover:bg-red-50"
                                    : "text-green-600 hover:bg-green-50"
                                }`}
                            >
                              {updatingId === user.id ? (
                                <Loader2 size={17}
                                  className="animate-spin" />
                              ) : user.is_active ? (
                                <UserX size={17} />
                              ) : (
                                <UserCheck size={17} />
                              )}
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <Pagination
              page={page}
              totalPages={data.total_pages}
              total={data.total}
              pageSize={pageSize}
              onPageChange={setPage}
            />
          </>
        )}
      </div>

      {formOpen && (
        <UserForm
          user={editingUser}
          onClose={() => {
            setFormOpen(false);
            setEditingUser(undefined);
          }}
          onSuccess={loadUsers}
        />
      )}
    </div>
  );
}

export default function UsersPage() {
  return (
    <ProtectedRoute allowedRoles={["admin"]}>
      <UserManagement />
    </ProtectedRoute>
  );
}
