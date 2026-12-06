
"use client";

import { useEffect, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import type { UserRole } from "@/types/auth";

export default function ProtectedRoute({
  children,
  allowedRoles,
}: {
  children: ReactNode;
  allowedRoles?: UserRole[];
}) {
  const router = useRouter();
  const { user, loading } = useAuth();

  const unauthorized =
    user &&
    allowedRoles &&
    !allowedRoles.includes(user.role);

  useEffect(() => {
    if (!loading && !user) {
      router.replace("/login");
    } else if (!loading && unauthorized) {
      router.replace("/dashboard");
    }
  }, [loading, user, unauthorized, router]);

  if (loading || !user || unauthorized) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="flex items-center gap-3 text-slate-500">
          <Loader2 className="animate-spin text-blue-600" />
          Loading workspace...
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
