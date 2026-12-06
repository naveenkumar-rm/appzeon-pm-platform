
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu } from "lucide-react";
import { useAuth } from "@/context/AuthContext";

export default function Header({
  onMenuClick,
}: {
  onMenuClick: () => void;
}) {
  const { user } = useAuth();
  const pathname = usePathname();

  const titles: Record<string, string> = {
    users: "User Management",
    projects: "Projects",
    tasks: "Tasks",
    activity: "Activity History",
    profile: "My Profile",
  };

  const section = pathname.split("/")[2];
  const title = titles[section] || "Dashboard";

  return (
    <header className="sticky top-0 z-30 h-16
      bg-white border-b border-slate-200
      flex items-center justify-between px-4 sm:px-6">

      <div className="flex items-center gap-3">
        <button
          onClick={onMenuClick}
          aria-label="Open navigation menu"
          className="lg:hidden p-2 rounded-lg hover:bg-slate-100"
        >
          <Menu size={24} />
        </button>

        <h2 className="text-lg font-semibold text-slate-800">
          {title}
        </h2>
      </div>

      <Link
        href="/dashboard/profile"
        className="flex items-center gap-3"
      >
        <div className="hidden sm:block text-right">
          <p className="text-sm font-semibold">
            {user?.full_name}
          </p>

          <p className="text-xs text-slate-500 capitalize">
            {user?.role.replaceAll("_", " ")}
          </p>
        </div>

        <div className="w-10 h-10 rounded-full
          bg-blue-100 text-blue-700
          flex items-center justify-center font-bold">
          {user?.full_name.charAt(0).toUpperCase()}
        </div>
      </Link>
    </header>
  );
}
