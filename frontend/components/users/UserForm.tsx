
"use client";

import { useState, type FormEvent } from "react";
import { X, Loader2 } from "lucide-react";
import toast from "react-hot-toast";

import type { User } from "@/types/auth";
import { userService } from "@/services/user.service";
import { getApiError } from "@/utils/api-error";

export default function UserForm({
  user,
  onClose,
  onSuccess,
}: {
  user?: User;
  onClose: () => void;
  onSuccess: () => void;
}) {
  const [fullName, setFullName] = useState(
    user?.full_name || ""
  );

  const [email, setEmail] = useState(
    user?.email || ""
  );

  const [password, setPassword] = useState("");

  const [role, setRole] = useState<
    "project_manager" | "developer"
  >(
    user?.role === "project_manager"
      ? "project_manager"
      : "developer"
  );

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();
    setError("");
    setSaving(true);

    try {
      if (user) {
        await userService.updateUser(user.id, {
          full_name: fullName.trim(),
          email: email.trim().toLowerCase(),
        });
      } else {
        await userService.createUser({
          full_name: fullName.trim(),
          email: email.trim().toLowerCase(),
          password,
          role,
        });
      }

      toast.success(
        user
          ? "User updated successfully."
          : "User registered successfully."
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

  return (
    <div className="fixed inset-0 z-[60]
      bg-black/50 flex items-center
      justify-center p-4">

      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="user-form-title"
        className="bg-white w-full max-w-lg
          rounded-xl shadow-xl max-h-[90vh]
          overflow-y-auto"
      >
        <div className="flex items-center
          justify-between border-b
          border-slate-200 p-5">

          <h2
            id="user-form-title"
            className="text-xl font-semibold"
          >
            {user ? "Edit User" : "Register New User"}
          </h2>

          <button
            onClick={onClose}
            disabled={saving}
            aria-label="Close form"
          >
            <X size={22} />
          </button>
        </div>

        <form
          onSubmit={handleSubmit}
          className="p-5 space-y-4"
        >
          {error && (
            <div role="alert"
              className="bg-red-50 text-red-700
                rounded-lg p-3 text-sm">
              {error}
            </div>
          )}

          <div>
            <label htmlFor="full-name"
              className="block text-sm font-medium mb-2">
              Full Name
            </label>

            <input
              id="full-name"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              required
              minLength={2}
              maxLength={150}
              className={inputClass}
            />
          </div>

          <div>
            <label htmlFor="user-email"
              className="block text-sm font-medium mb-2">
              Email Address
            </label>

            <input
              id="user-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              maxLength={255}
              className={inputClass}
            />
          </div>

          {!user && (
            <>
              <div>
                <label htmlFor="new-password"
                  className="block text-sm font-medium mb-2">
                  Password
                </label>

                <input
                  id="new-password"
                  type="password"
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) =>
                    setPassword(e.target.value)
                  }
                  required
                  minLength={12}
                  maxLength={128}
                  className={inputClass}
                />

                <p className="text-xs text-slate-500 mt-1">
                  Minimum 12 characters.
                </p>
              </div>

              <div>
                <label htmlFor="user-role"
                  className="block text-sm font-medium mb-2">
                  Role
                </label>

                <select
                  id="user-role"
                  value={role}
                  onChange={(e) =>
                    setRole(
                      e.target.value as
                        "project_manager" | "developer"
                    )
                  }
                  className={inputClass}
                >
                  <option value="developer">
                    Developer
                  </option>

                  <option value="project_manager">
                    Project Manager
                  </option>
                </select>
              </div>
            </>
          )}

          {user && (
            <p className="text-sm text-slate-500">
              Role: {user.role.replaceAll("_", " ")}
              {" — "}Role changes are restricted.
            </p>
          )}

          <div className="flex justify-end gap-3 pt-4">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="border border-slate-300
                px-4 py-2.5 rounded-lg"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={saving}
              className="bg-blue-600 text-white
                rounded-lg px-4 py-2.5 flex
                items-center gap-2 disabled:opacity-50"
            >
              {saving && (
                <Loader2 size={17}
                  className="animate-spin" />
              )}

              {saving
                ? "Saving..."
                : user
                  ? "Save Changes"
                  : "Register User"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
