
"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";

import {
  LayoutDashboard,
  Users,
  FolderKanban,
  ListTodo,
  Activity,
  UserCircle,
  LogOut,
  X,
} from "lucide-react";

import { useAuth } from "@/context/AuthContext";
import type { UserRole } from "@/types/auth";

const allRoles: UserRole[] = [
  "admin",
  "project_manager",
  "developer",
];

const navigation = [
  {
    label: "Dashboard",
    href: "/dashboard",
    icon: LayoutDashboard,
    roles: allRoles,
  },
  {
    label: "User Management",
    href: "/dashboard/users",
    icon: Users,
    roles: ["admin"],
  },
  {
    label: "Projects",
    href: "/dashboard/projects",
    icon: FolderKanban,
    roles: allRoles,
  },
  {
    label: "Tasks",
    href: "/dashboard/tasks",
    icon: ListTodo,
    roles: allRoles,
  },
  {
    label: "Activity History",
    href: "/dashboard/activity",
    icon: Activity,
    roles: allRoles,
  },
  {
    label: "My Profile",
    href: "/dashboard/profile",
    icon: UserCircle,
    roles: allRoles,
  },
];

export default function Sidebar({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout } = useAuth();

  if (!user) return null;

  return (
    <>
      {open && (
        <div
          className="fixed inset-0 bg-black/50 z-40 lg:hidden"
          onClick={onClose}
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50
          w-64 bg-slate-900 text-white
          flex flex-col transition-transform
          duration-300 lg:translate-x-0
          ${open ? "translate-x-0" : "-translate-x-full"}`}
      >
        <div className="flex items-center gap-3 p-6 border-b border-slate-800">
          <div className="bg-blue-600 rounded-xl p-2.5">
            <LayoutDashboard size={24} />
          </div>

          <div>
            <h1 className="font-bold text-xl">
              APPZEON
            </h1>
            <p className="text-xs text-slate-400">
              Project Management
            </p>
          </div>

          <button
            onClick={onClose}
            aria-label="Close menu"
            className="ml-auto lg:hidden"
          >
            <X size={20} />
          </button>
        </div>

        <div className="px-4 pt-6 pb-3">
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
            Workspace
          </p>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 space-y-1">
          {navigation
            .filter((item) =>
              item.roles.includes(user.role)
            )
            .map((item) => {
              const Icon = item.icon;

              const active =
                item.href === "/dashboard"
                  ? pathname === item.href
                  : pathname === item.href ||
                    pathname.startsWith(item.href + "/");

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={onClose}
                  aria-current={active ? "page" : undefined}
                  className={`flex items-center gap-3
                    px-4 py-3 rounded-lg text-sm
                    font-medium transition
                    ${
                      active
                        ? "bg-blue-600 text-white"
                        : "text-slate-300 hover:bg-slate-800"
                    }`}
                >
                  <Icon size={19} />
                  {item.label}
                </Link>
              );
            })}
        </nav>

        <div className="border-t border-slate-800 p-4">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 shrink-0 rounded-full bg-blue-600 flex items-center justify-center font-bold">
              {user.full_name.charAt(0).toUpperCase()}
            </div>

            <div className="min-w-0">
              <p className="text-sm font-semibold truncate">
                {user.full_name}
              </p>

              <p className="text-xs text-slate-400 capitalize">
                {user.role.replaceAll("_", " ")}
              </p>
            </div>
          </div>

          <button
            onClick={() => {
              logout();
              router.replace("/login");
            }}
            className="w-full flex items-center gap-3
              rounded-lg px-4 py-3 text-sm
              text-slate-300 hover:bg-red-600/20
              hover:text-red-400"
          >
            <LogOut size={18} />
            Logout
          </button>
        </div>
      </aside>
    </>
  );
}
