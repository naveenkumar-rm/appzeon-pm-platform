
"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import axios from "axios";
import toast from "react-hot-toast";

import {
  Eye,
  EyeOff,
  Mail,
  LockKeyhole,
  LayoutDashboard,
  CheckCircle2,
  Loader2,
} from "lucide-react";

import { useAuth } from "@/context/AuthContext";

export default function LoginPage() {
  const router = useRouter();
  const { login } = useAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] =
    useState(false);

  const [submitting, setSubmitting] =
    useState(false);

  const [error, setError] = useState("");

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();
    setError("");

    if (!email.trim() || !password) {
      setError("Please enter your email and password.");
      return;
    }

    setSubmitting(true);

    try {
      const user = await login({
        email: email.trim().toLowerCase(),
        password,
      });

      toast.success(`Welcome, ${user.full_name}!`);

      router.replace("/dashboard");
    } catch (err: unknown) {
      let message = "Unable to sign in. Please try again.";

      if (axios.isAxiosError(err)) {
        if (err.response?.status === 401) {
          message = "Invalid email or password.";
        } else if (!err.response) {
          message = "Unable to connect to the server.";
        } else if (err.response?.status === 422) {
          message = "Please check your login details.";
        }
      }

      setError(message);
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="min-h-screen grid lg:grid-cols-2">

      {/* Branding section */}

      <section className="hidden lg:flex flex-col
        justify-between bg-slate-900 text-white
        p-12 xl:p-16">

        <div className="flex items-center gap-3">
          <div className="bg-blue-600 p-3 rounded-xl">
            <LayoutDashboard size={26} />
          </div>

          <div>
            <h1 className="text-2xl font-bold">
              APPZEON
            </h1>

            <p className="text-xs text-slate-400">
              PROJECT MANAGEMENT PLATFORM
            </p>
          </div>
        </div>

        <div>
          <h2 className="text-4xl xl:text-5xl
            font-bold leading-tight">

            Manage projects.

            <span className="block text-blue-400 mt-2">
              Empower teams.
            </span>
          </h2>

          <p className="mt-6 text-slate-300
            text-lg max-w-md">

            One workspace to manage projects,
            collaborate with your team and track
            performance.
          </p>

          <div className="mt-10 space-y-5">
            {[
              "Streamlined project management",
              "Seamless team collaboration",
              "Real-time performance analytics",
              "Secure role-based access",
            ].map((feature) => (
              <div
                key={feature}
                className="flex items-center gap-3"
              >
                <CheckCircle2
                  size={20}
                  className="text-blue-400"
                />

                <span className="text-slate-200">
                  {feature}
                </span>
              </div>
            ))}
          </div>
        </div>

        <p className="text-sm text-slate-400">
          APPZEON Project Management Platform
        </p>
      </section>

      {/* Login form section */}

      <section className="flex items-center
        justify-center bg-white p-6 sm:p-12">

        <div className="w-full max-w-md">

          <div className="lg:hidden flex
            items-center gap-3 mb-10">

            <div className="bg-blue-600 text-white
              p-3 rounded-xl">

              <LayoutDashboard size={24} />
            </div>

            <span className="text-2xl font-bold">
              APPZEON
            </span>
          </div>

          <h2 className="text-3xl font-bold
            text-slate-900">

            Welcome back
          </h2>

          <p className="mt-2 text-slate-500">
            Sign in to your workspace to continue.
          </p>

          {error && (
            <div
              role="alert"
              className="mt-6 rounded-lg border
                border-red-200 bg-red-50 p-3
                text-sm text-red-700"
            >
              {error}
            </div>
          )}

          <form
            onSubmit={handleSubmit}
            className="mt-8 space-y-6"
          >

            <div>
              <label
                htmlFor="email"
                className="block text-sm
                  font-semibold mb-2"
              >
                Email address
              </label>

              <div className="relative">
                <Mail
                  size={18}
                  className="absolute left-3 top-4
                    text-slate-400"
                />

                <input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(event) =>
                    setEmail(event.target.value)
                  }
                  placeholder="you@example.com"
                  autoComplete="email"
                  required
                  disabled={submitting}
                  className="w-full rounded-lg border
                    border-slate-300 py-3 pl-10 pr-4
                    outline-none focus:ring-2
                    focus:ring-blue-500"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="password"
                className="block text-sm
                  font-semibold mb-2"
              >
                Password
              </label>

              <div className="relative">
                <LockKeyhole
                  size={18}
                  className="absolute left-3 top-4
                    text-slate-400"
                />

                <input
                  id="password"
                  type={
                    showPassword ? "text" : "password"
                  }
                  value={password}
                  onChange={(event) =>
                    setPassword(event.target.value)
                  }
                  placeholder="Enter your password"
                  autoComplete="current-password"
                  required
                  maxLength={128}
                  disabled={submitting}
                  className="w-full rounded-lg border
                    border-slate-300 py-3 pl-10 pr-12
                    outline-none focus:ring-2
                    focus:ring-blue-500"
                />

                <button
                  type="button"
                  aria-label={
                    showPassword
                      ? "Hide password"
                      : "Show password"
                  }
                  onClick={() =>
                    setShowPassword(!showPassword)
                  }
                  className="absolute right-3 top-4
                    text-slate-500"
                >
                  {showPassword ? (
                    <EyeOff size={18} />
                  ) : (
                    <Eye size={18} />
                  )}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full flex items-center
                justify-center gap-2 rounded-lg
                bg-blue-600 py-3.5 font-semibold
                text-white hover:bg-blue-700
                transition disabled:opacity-60"
            >
              {submitting ? (
                <>
                  <Loader2
                    size={20}
                    className="animate-spin"
                  />
                  Signing in...
                </>
              ) : (
                "Sign in"
              )}
            </button>
          </form>

          <p className="mt-8 text-center
            text-sm text-slate-500">

            Secure role-based access.
            <br />
            Contact your administrator for an account.
          </p>
        </div>
      </section>
    </main>
  );
}
