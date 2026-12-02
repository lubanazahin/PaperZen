"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  ArrowRight,
  Bell,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  Clock,
  Eye,
  EyeOff,
  Loader2,
  LockKeyhole,
  Mail,
  Sparkles,
} from "lucide-react";

import { PaperZenBrand } from "@/components/paperzen-brand";
import {
  loginWithEmail,
  loginWithGoogle,
  saveSession,
  type Session,
} from "@/lib/api";
import { STUDY_TOPICS } from "@/lib/mock-data";
import { cn } from "@/lib/utils";

const navLinks = ["Features", "Study Plans", "Reminders"];

const GoogleIcon = () => (
  <svg viewBox="0 0 24 24" className="size-5" aria-hidden="true">
    <path
      fill="#4285F4"
      d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.27-4.74 3.27-8.1z"
    />
    <path
      fill="#34A853"
      d="M12 23c2.97 0 5.46-.98 7.28-2.65l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84A11 11 0 0 0 12 23z"
    />
    <path
      fill="#FBBC05"
      d="M5.84 14.11a6.6 6.6 0 0 1 0-4.22V7.05H2.18a11 11 0 0 0 0 9.9l3.66-2.84z"
    />
    <path
      fill="#EA4335"
      d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1A11 11 0 0 0 2.18 7.05l3.66 2.84c.87-2.6 3.3-4.51 6.16-4.51z"
    />
  </svg>
);

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("student@paperzen.app");
  const [password, setPassword] = useState("paperzen-demo");
  const [showPassword, setShowPassword] = useState(false);
  const [isBusy, setIsBusy] = useState(false);
  const [selectedTopic, setSelectedTopic] = useState("Exam Prep");

  async function finishAuth(session: Session, message: string) {
    saveSession(session);
    toast.success(message, {
      description: "Your demo study workspace is ready.",
    });
    router.push("/setup");
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsBusy(true);
    try {
      const session = await loginWithEmail(email.trim(), password);
      await finishAuth(session, "Welcome back to PaperZen");
    } catch {
      toast.error("We could not sign you in. Please try again.");
    } finally {
      setIsBusy(false);
    }
  }

  async function handleGoogle() {
    setIsBusy(true);
    try {
      const session = await loginWithGoogle(email.trim() || "student@paperzen.app");
      await finishAuth(session, "Signed in with Google");
    } catch {
      toast.error("Google sign-in is unavailable right now.");
    } finally {
      setIsBusy(false);
    }
  }

  async function handleDemo() {
    setIsBusy(true);
    try {
      const session = await loginWithEmail("judge@paperzen.app", "instant-demo");
      await finishAuth(session, "Instant demo session started");
    } finally {
      setIsBusy(false);
    }
  }

  function handleTopic(topic: string) {
    setSelectedTopic(topic);
    toast("Study template selected", {
      description: `${topic} — sign in to build your roadmap.`,
    });
  }

  return (
    <div className="flex min-h-svh flex-col bg-white">
      <header className="mx-auto flex w-full max-w-7xl items-center justify-between px-5 py-5 sm:px-8 lg:px-12">
        <PaperZenBrand href="/login" />
        <nav className="hidden items-center gap-8 text-sm font-medium text-slate-600 md:flex">
          {navLinks.map((link) => (
            <a
              key={link}
              href="#"
              className="rounded-full px-2 py-1 transition-colors hover:text-slate-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
            >
              {link}
            </a>
          ))}
        </nav>
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={handleDemo}
            className="hidden rounded-full px-4 py-2 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 sm:inline-flex"
          >
            Join now
          </button>
          <a
            href="#signin"
            className="inline-flex items-center rounded-full border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-800 transition-colors hover:border-slate-400 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
          >
            Sign in
          </a>
        </div>
      </header>

      <main className="mx-auto grid w-full max-w-7xl flex-1 items-center gap-14 px-5 py-10 sm:px-8 lg:grid-cols-2 lg:gap-20 lg:px-12 lg:py-16">
        <section className="paperzen-rise mx-auto w-full max-w-md lg:mx-0">
          <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-blue-100 bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
            <Sparkles className="size-3.5" aria-hidden="true" />
            AI-powered study planning
          </div>
          <h1 className="text-4xl font-light tracking-tight text-slate-800 lg:text-5xl">
            Welcome to your smart study workspace
          </h1>
          <p className="mt-4 text-base leading-7 text-slate-500">
            Upload a PDF and PaperZen turns it into a calm, day-by-day roadmap
            with notes, reminders, and quick quizzes.
          </p>

          <form id="signin" onSubmit={handleSubmit} className="mt-8 space-y-4">
            <div>
              <label
                htmlFor="email"
                className="mb-1.5 block text-sm font-medium text-slate-700"
              >
                Email or phone number
              </label>
              <div className="relative">
                <Mail
                  className="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 text-slate-400"
                  aria-hidden="true"
                />
                <input
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="you@university.edu"
                  className="h-14 w-full rounded-2xl border border-slate-300 bg-white pl-12 pr-4 text-base text-slate-900 outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="password"
                className="mb-1.5 block text-sm font-medium text-slate-700"
              >
                Password
              </label>
              <div className="relative">
                <LockKeyhole
                  className="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 text-slate-400"
                  aria-hidden="true"
                />
                <input
                  id="password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="Enter your password"
                  className="h-14 w-full rounded-2xl border border-slate-300 bg-white pl-12 pr-20 text-base text-slate-900 outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((current) => !current)}
                  aria-pressed={showPassword}
                  className="absolute right-2 top-1/2 inline-flex h-10 items-center gap-1 rounded-full px-3 text-sm font-semibold text-slate-600 transition hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                >
                  {showPassword ? (
                    <EyeOff className="size-4" aria-hidden="true" />
                  ) : (
                    <Eye className="size-4" aria-hidden="true" />
                  )}
                  {showPassword ? "Hide" : "Show"}
                </button>
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                className="rounded-full px-2 py-1 text-sm font-semibold text-blue-700 transition hover:text-blue-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                onClick={() =>
                  toast("Password reset link sent", {
                    description: "Check your inbox for a magic reset link.",
                  })
                }
              >
                Forgot password?
              </button>
            </div>

            <button
              type="submit"
              disabled={isBusy}
              className="inline-flex h-14 w-full items-center justify-center gap-2 rounded-full bg-blue-600 px-6 text-base font-semibold text-white shadow-lg shadow-blue-600/20 transition hover:bg-blue-700 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-blue-500/30 disabled:cursor-not-allowed disabled:opacity-70"
            >
              {isBusy ? (
                <Loader2 className="size-5 animate-spin" aria-hidden="true" />
              ) : (
                <LockKeyhole className="size-5" aria-hidden="true" />
              )}
              Sign in
            </button>
          </form>

          <div className="my-6 flex items-center gap-4">
            <span className="h-px flex-1 bg-slate-200" />
            <span className="text-xs font-medium uppercase tracking-widest text-slate-400">
              or
            </span>
            <span className="h-px flex-1 bg-slate-200" />
          </div>

          <button
            type="button"
            onClick={handleGoogle}
            disabled={isBusy}
            className="inline-flex h-14 w-full items-center justify-center gap-3 rounded-full border border-slate-300 bg-white px-6 text-base font-semibold text-slate-800 transition hover:border-slate-400 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-blue-500/20 disabled:cursor-not-allowed disabled:opacity-70"
          >
            <GoogleIcon />
            Sign in with Google
          </button>

          <p className="mt-5 text-center text-sm text-slate-500">
            Judging a demo?{" "}
            <button
              type="button"
              onClick={handleDemo}
              className="font-semibold text-blue-700 underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
            >
              Try Instant Demo
            </button>
          </p>
        </section>

        <section className="paperzen-rise paperzen-delay-2 mx-auto w-full max-w-xl">
          <StudyWorkspacePreview />
        </section>
      </main>

      <section className="border-t border-slate-200 bg-slate-50">
        <div className="mx-auto flex w-full max-w-7xl flex-col gap-5 px-5 py-7 sm:px-8 lg:flex-row lg:items-center lg:justify-between lg:px-12">
          <div>
            <p className="text-sm font-semibold text-slate-800">
              Explore study templates & goals
            </p>
            <p className="mt-1 text-sm text-slate-500">
              Pick a starting point, then tailor it after sign-in.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {STUDY_TOPICS.map((topic) => (
              <button
                key={topic}
                type="button"
                onClick={() => handleTopic(topic)}
                className={cn(
                  "rounded-full border px-4 py-2 text-sm font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500",
                  selectedTopic === topic
                    ? "border-blue-600 bg-blue-600 text-white shadow-sm shadow-blue-600/20"
                    : "border-slate-200 bg-white text-slate-600 hover:border-blue-200 hover:text-blue-700",
                )}
              >
                {topic}
              </button>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}

function StudyWorkspacePreview() {
  const tasks = [
    { title: "Neural networks", detail: "Pages 28–36", done: true },
    { title: "Backpropagation", detail: "Pages 37–45", done: true },
    { title: "Model evaluation", detail: "Pages 46–54", done: false },
  ];

  return (
    <div className="relative">
      <div className="absolute -left-3 top-10 hidden rotate-[-4deg] rounded-2xl border border-blue-100 bg-white px-4 py-3 shadow-xl shadow-slate-200/70 sm:block">
        <div className="flex items-center gap-2 text-blue-700">
          <CalendarDays className="size-4" aria-hidden="true" />
          <span className="text-xs font-semibold uppercase tracking-wide">
            18 pages/day
          </span>
        </div>
      </div>
      <div className="absolute -right-2 bottom-16 hidden rotate-[3deg] rounded-2xl border border-emerald-100 bg-white px-4 py-3 shadow-xl shadow-slate-200/70 sm:block">
        <div className="flex items-center gap-2 text-emerald-700">
          <CheckCircle2 className="size-4" aria-hidden="true" />
          <span className="text-xs font-semibold uppercase tracking-wide">
            12 day streak
          </span>
        </div>
      </div>

      <div className="rounded-[2rem] border border-slate-200 bg-gradient-to-br from-slate-50 via-white to-blue-50 p-3 shadow-2xl shadow-slate-200/70 sm:p-5">
        <div className="rounded-[1.5rem] border border-slate-200 bg-white p-5 sm:p-7">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="size-2.5 rounded-full bg-red-300" />
              <span className="size-2.5 rounded-full bg-amber-300" />
              <span className="size-2.5 rounded-full bg-emerald-300" />
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
              <Clock className="size-3.5" aria-hidden="true" />
              Day 4 of 7
            </span>
          </div>

          <div className="mt-7 flex items-start justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-slate-400">
                Today&apos;s focus
              </p>
              <h2 className="mt-1 text-2xl font-semibold tracking-tight text-slate-900">
                Machine Learning Notes
              </h2>
            </div>
            <div className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-blue-600 text-white shadow-lg shadow-blue-600/25">
              <BookOpen className="size-6" aria-hidden="true" />
            </div>
          </div>

          <div className="mt-5">
            <div className="flex items-center justify-between text-xs font-medium text-slate-500">
              <span>Study progress</span>
              <span>57%</span>
            </div>
            <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-slate-100">
              <div className="h-full w-[57%] rounded-full bg-gradient-to-r from-blue-500 to-blue-600" />
            </div>
          </div>

          <div className="mt-6 space-y-3">
            {tasks.map((task) => (
              <div
                key={task.title}
                className="flex items-center gap-3 rounded-2xl border border-slate-100 bg-slate-50/70 px-4 py-3"
              >
                <span
                  className={cn(
                    "flex size-6 shrink-0 items-center justify-center rounded-full border",
                    task.done
                      ? "border-emerald-600 bg-emerald-600 text-white"
                      : "border-slate-300 bg-white text-transparent",
                  )}
                >
                  <CheckCircle2 className="size-4" aria-hidden="true" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-slate-800">
                    {task.title}
                  </p>
                  <p className="text-xs text-slate-500">{task.detail}</p>
                </div>
                {task.done ? (
                  <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700">
                    Done
                  </span>
                ) : (
                  <span className="rounded-full bg-blue-50 px-2.5 py-1 text-[11px] font-semibold text-blue-700">
                    Today
                  </span>
                )}
              </div>
            ))}
          </div>

          <div className="mt-6 flex items-center justify-between rounded-2xl bg-slate-900 px-4 py-3 text-white">
            <div className="flex items-center gap-2.5">
              <Bell className="size-4 text-blue-300" aria-hidden="true" />
              <div>
                <p className="text-xs font-semibold">Next reminder</p>
                <p className="text-[11px] text-slate-400">Tonight at 08:30 PM</p>
              </div>
            </div>
            <ArrowRight className="size-4 text-slate-400" aria-hidden="true" />
          </div>
        </div>
      </div>

      <div className="mt-5 flex flex-wrap items-center justify-center gap-2 text-xs text-slate-500 sm:justify-start">
        <span className="rounded-full border border-slate-200 bg-white px-3 py-1">
          PDF → roadmap in seconds
        </span>
        <span className="rounded-full border border-slate-200 bg-white px-3 py-1">
          Smart daily reminders
        </span>
        <span className="rounded-full border border-slate-200 bg-white px-3 py-1">
          AI notes + quizzes
        </span>
      </div>
    </div>
  );
}
