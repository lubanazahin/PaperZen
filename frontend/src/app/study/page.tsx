"use client";

import { useMemo, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { toast } from "sonner";
import {
  ArrowRight,
  BookOpenCheck,
  Check,
  CheckCircle2,
  ClipboardCopy,
  Clock,
  FileText,
  Lightbulb,
  RefreshCw,
  Sparkles,
  X,
} from "lucide-react";

import { PaperZenBrand } from "@/components/paperzen-brand";
import { MOCK_STUDY_PLAN, type StudyPlan } from "@/lib/mock-data";
import { cn } from "@/lib/utils";

function subscribeToPlan(onChange: () => void) {
  if (typeof window === "undefined") return () => {};
  window.addEventListener("storage", onChange);
  window.addEventListener("paperzen:plan", onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener("paperzen:plan", onChange);
  };
}

function getPlanSnapshot() {
  if (typeof window === "undefined") return "";
  return window.localStorage.getItem("paperzen:plan") ?? "";
}

export default function StudyPage() {
  const planSnapshot = useSyncExternalStore(
    subscribeToPlan,
    getPlanSnapshot,
    () => "",
  );
  const plan = useMemo<StudyPlan>(() => {
    if (!planSnapshot) return MOCK_STUDY_PLAN;
    try {
      return JSON.parse(planSnapshot) as StudyPlan;
    } catch {
      return MOCK_STUDY_PLAN;
    }
  }, [planSnapshot]);
  const [questionIndex, setQuestionIndex] = useState(0);
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [checked, setChecked] = useState(false);

  const question = plan.quiz[questionIndex];
  const isCorrect = checked && selectedIndex === question.answerIndex;
  const progress = Math.min(
    100,
    Math.round((plan.currentDay / Math.max(1, plan.targetDays)) * 100),
  );

  const notesText = useMemo(
    () =>
      [
        `${plan.notes.title} — PaperZen study notes`,
        "",
        "Key concepts",
        ...plan.notes.keyConcepts.map((concept) => `• ${concept}`),
        "",
        "Summary",
        plan.notes.summary,
      ].join("\n"),
    [plan],
  );

  async function copyNotes() {
    try {
      await navigator.clipboard.writeText(notesText);
      toast.success("Notes copied to clipboard");
    } catch {
      toast.error("Clipboard is unavailable in this browser.");
    }
  }

  function checkAnswer() {
    if (selectedIndex === null) return;
    setChecked(true);
  }

  function nextQuestion() {
    if (questionIndex >= plan.quiz.length - 1) {
      setQuestionIndex(0);
    } else {
      setQuestionIndex((current) => current + 1);
    }
    setSelectedIndex(null);
    setChecked(false);
  }

  return (
    <div className="flex min-h-svh flex-col bg-slate-50">
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/90 backdrop-blur">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-3 px-5 py-3 sm:px-8 lg:flex-row lg:items-center lg:justify-between lg:gap-6 lg:py-4">
          <div className="flex items-center justify-between gap-3">
            <PaperZenBrand href="/study" />
            <Link
              href="/setup"
              className="inline-flex items-center gap-2 rounded-full border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:border-slate-400 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 lg:hidden"
            >
              <FileText className="size-4" aria-hidden="true" />
              Change PDF / Plan
            </Link>
          </div>

          <div className="flex flex-1 flex-col gap-1.5 lg:max-w-md">
            <div className="flex items-center justify-between gap-3 text-xs font-semibold text-slate-500">
              <span>
                Study Progress: Day {plan.currentDay} of {plan.targetDays} (
                {progress}%)
              </span>
              <span className="inline-flex items-center gap-1 text-blue-700">
                <Clock className="size-3.5" aria-hidden="true" />
                {plan.notifications[0] ?? "09:00 AM"}
              </span>
            </div>
            <div
              className="h-2 overflow-hidden rounded-full bg-slate-100"
              role="progressbar"
              aria-valuenow={progress}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="Study progress"
            >
              <div
                className="h-full rounded-full bg-gradient-to-r from-blue-500 to-blue-600 transition-all"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>

          <Link
            href="/setup"
            className="hidden items-center gap-2 rounded-full border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition hover:border-slate-400 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 lg:inline-flex"
          >
            <FileText className="size-4" aria-hidden="true" />
            Change PDF / Plan
          </Link>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-5 py-8 sm:px-8 lg:py-12">
        <div className="mb-7 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
              <Sparkles className="size-3.5" aria-hidden="true" />
              Step 2 of 2 · Today&apos;s study workspace
            </div>
            <h1 className="mt-3 text-3xl font-semibold tracking-tight text-slate-900 sm:text-4xl">
              {plan.notes.title}
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500 sm:text-base">
              {plan.file.name} · {plan.file.type} · {plan.file.sizeLabel} ·{" "}
              {plan.pagesPerDay} pages/day
            </p>
          </div>
          <div className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-xs text-slate-500 shadow-sm">
            <CheckCircle2 className="size-4 text-emerald-600" aria-hidden="true" />
            <span>
              <span className="font-semibold text-slate-800">3 days</span> already
              completed
            </span>
          </div>
        </div>

        <div className="grid gap-8 lg:grid-cols-2">
          <section className="paperzen-rise overflow-hidden rounded-[2rem] border border-slate-200 bg-white shadow-xl shadow-slate-200/50">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-6 py-5">
              <div className="flex items-center gap-3">
                <span className="flex size-10 items-center justify-center rounded-2xl bg-blue-50 text-blue-600">
                  <BookOpenCheck className="size-5" aria-hidden="true" />
                </span>
                <div>
                  <h2 className="text-base font-semibold text-slate-900">
                    AI Generated Short Notes
                  </h2>
                  <p className="text-xs text-slate-500">
                    Distilled from today&apos;s pages
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => void copyNotes()}
                className="inline-flex items-center gap-2 rounded-full border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:border-slate-400 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
              >
                <ClipboardCopy className="size-4" aria-hidden="true" />
                Copy Notes
              </button>
            </div>

            <div className="space-y-6 p-6">
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-widest text-slate-400">
                  Key Concepts
                </h3>
                <ul className="mt-3 space-y-3">
                  {plan.notes.keyConcepts.map((concept) => (
                    <li key={concept} className="flex gap-3">
                      <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-blue-600 text-white">
                        <Check className="size-3" aria-hidden="true" />
                      </span>
                      <span className="text-sm leading-6 text-slate-600">
                        {concept}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="rounded-2xl border border-amber-100 bg-amber-50/70 p-4">
                <div className="flex items-center gap-2 text-amber-800">
                  <Lightbulb className="size-4" aria-hidden="true" />
                  <h3 className="text-xs font-semibold uppercase tracking-widest">
                    Summary
                  </h3>
                </div>
                <p className="mt-2 text-sm leading-6 text-amber-900/80">
                  {plan.notes.summary}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-2xl bg-slate-50 p-4">
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                    Pages today
                  </p>
                  <p className="mt-1 text-2xl font-semibold text-slate-900">
                    {plan.pagesPerDay}
                  </p>
                </div>
                <div className="rounded-2xl bg-slate-50 p-4">
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                    Reminders
                  </p>
                  <p className="mt-1 text-sm font-semibold text-slate-900">
                    {plan.notifications.join(" · ")}
                  </p>
                </div>
              </div>
            </div>
          </section>

          <section className="paperzen-rise paperzen-delay-1 overflow-hidden rounded-[2rem] border border-slate-200 bg-white shadow-xl shadow-slate-200/50">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-6 py-5">
              <div className="flex items-center gap-3">
                <span className="flex size-10 items-center justify-center rounded-2xl bg-violet-50 text-violet-600">
                  <Sparkles className="size-5" aria-hidden="true" />
                </span>
                <div>
                  <h2 className="text-base font-semibold text-slate-900">
                    Quick AI Quiz
                  </h2>
                  <p className="text-xs text-slate-500">
                    Question {questionIndex + 1} of {plan.quiz.length}
                  </p>
                </div>
              </div>
              <div className="flex gap-1.5" aria-hidden="true">
                {plan.quiz.map((item, index) => (
                  <span
                    key={item.id}
                    className={cn(
                      "h-1.5 w-5 rounded-full",
                      index <= questionIndex ? "bg-violet-500" : "bg-slate-200",
                    )}
                  />
                ))}
              </div>
            </div>

            <div className="p-6">
              <h3 className="text-lg font-semibold leading-7 text-slate-900">
                {question.question}
              </h3>

              <div className="mt-5 space-y-2.5" role="radiogroup" aria-label="Quiz options">
                {question.options.map((option, index) => {
                  const isSelected = selectedIndex === index;
                  const isAnswer = question.answerIndex === index;
                  const showCorrect = checked && isAnswer;
                  const showWrong = checked && isSelected && !isAnswer;

                  return (
                    <button
                      key={option}
                      type="button"
                      role="radio"
                      aria-checked={isSelected}
                      disabled={checked}
                      onClick={() => setSelectedIndex(index)}
                      className={cn(
                        "flex w-full items-center gap-3 rounded-2xl border px-4 py-3 text-left text-sm font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 disabled:cursor-default",
                        showCorrect &&
                          "border-emerald-500 bg-emerald-50 text-emerald-900",
                        showWrong && "border-red-400 bg-red-50 text-red-900",
                        !checked &&
                          isSelected &&
                          "border-violet-500 bg-violet-50 text-violet-900",
                        !checked &&
                          !isSelected &&
                          "border-slate-200 bg-white text-slate-700 hover:border-violet-300 hover:bg-violet-50/40",
                        checked &&
                          !isAnswer &&
                          !isSelected &&
                          "border-slate-200 bg-slate-50 text-slate-400",
                      )}
                    >
                      <span
                        className={cn(
                          "flex size-6 shrink-0 items-center justify-center rounded-full border text-xs font-semibold",
                          showCorrect && "border-emerald-600 bg-emerald-600 text-white",
                          showWrong && "border-red-500 bg-red-500 text-white",
                          !checked &&
                            isSelected &&
                            "border-violet-600 bg-violet-600 text-white",
                          !checked &&
                            !isSelected &&
                            "border-slate-300 bg-white text-slate-500",
                          checked &&
                            !isAnswer &&
                            !isSelected &&
                            "border-slate-200 bg-white text-slate-400",
                        )}
                      >
                        {showCorrect ? (
                          <Check className="size-3.5" aria-hidden="true" />
                        ) : showWrong ? (
                          <X className="size-3.5" aria-hidden="true" />
                        ) : (
                          String.fromCharCode(65 + index)
                        )}
                      </span>
                      <span className="flex-1">{option}</span>
                    </button>
                  );
                })}
              </div>

              {checked && (
                <div
                  className={cn(
                    "mt-5 rounded-2xl border p-4",
                    isCorrect
                      ? "border-emerald-200 bg-emerald-50"
                      : "border-red-200 bg-red-50",
                  )}
                  role="status"
                  aria-live="polite"
                >
                  <p
                    className={cn(
                      "flex items-center gap-2 text-sm font-semibold",
                      isCorrect ? "text-emerald-800" : "text-red-800",
                    )}
                  >
                    {isCorrect ? (
                      <CheckCircle2 className="size-4" aria-hidden="true" />
                    ) : (
                      <X className="size-4" aria-hidden="true" />
                    )}
                    {isCorrect ? "Nice work — that is correct." : "Not quite yet."}
                  </p>
                  <p
                    className={cn(
                      "mt-1.5 text-sm leading-6",
                      isCorrect ? "text-emerald-900/80" : "text-red-900/80",
                    )}
                  >
                    {question.explanation}
                  </p>
                </div>
              )}

              <div className="mt-6 flex flex-wrap items-center gap-3">
                {!checked ? (
                  <button
                    type="button"
                    onClick={checkAnswer}
                    disabled={selectedIndex === null}
                    className="inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-full bg-blue-600 px-6 text-sm font-semibold text-white shadow-lg shadow-blue-600/20 transition hover:bg-blue-700 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-blue-500/30 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    Check Answer
                    <Check className="size-4" aria-hidden="true" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={nextQuestion}
                    className="inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-full bg-blue-600 px-6 text-sm font-semibold text-white shadow-lg shadow-blue-600/20 transition hover:bg-blue-700 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-blue-500/30"
                  >
                    {questionIndex >= plan.quiz.length - 1 ? (
                      <>
                        Restart Quiz
                        <RefreshCw className="size-4" aria-hidden="true" />
                      </>
                    ) : (
                      <>
                        Next Question
                        <ArrowRight className="size-4" aria-hidden="true" />
                      </>
                    )}
                  </button>
                )}
              </div>

              <p className="mt-4 text-center text-xs text-slate-400">
                Select an answer, then check it to see instant feedback.
              </p>
            </div>
          </section>
        </div>

        <div className="mt-8 flex flex-col items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-5 py-4 text-sm text-slate-500 sm:flex-row">
          <span>
            Tomorrow:{" "}
            <span className="font-semibold text-slate-800">
              {plan.roadmap[plan.currentDay]?.topics[0] ?? "Model evaluation"}
            </span>
          </span>
          <Link
            href="/setup"
            className="inline-flex items-center gap-1.5 font-semibold text-blue-700 transition hover:text-blue-800"
          >
            Adjust plan
            <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        </div>
      </main>
    </div>
  );
}
