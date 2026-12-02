"use client";

import { useRef, useState, type DragEvent, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  Bell,
  CalendarDays,
  ChevronRight,
  Clock,
  FileText,
  Gauge,
  LogOut,
  Loader2,
  Sparkles,
  UploadCloud,
  Volume2,
} from "lucide-react";

import { PaperZenBrand } from "@/components/paperzen-brand";
import {
  Attachment,
  AttachmentContent,
  AttachmentDescription,
  AttachmentDownloadAction,
  AttachmentMedia,
  AttachmentRemoveAction,
  AttachmentTitle,
} from "@/components/ui/attachment";
import {
  clearSession,
  generateStudyPlan,
  loadSamplePdf,
  savePlan,
  uploadPdf,
} from "@/lib/api";
import type { UploadedPdf } from "@/lib/mock-data";
import { cn } from "@/lib/utils";

const dayPresets = [3, 7, 14, 30];

function formatTime(value: string) {
  const [hoursPart, minutesPart] = value.split(":");
  const hours = Number(hoursPart);
  if (Number.isNaN(hours)) return value;
  const suffix = hours >= 12 ? "PM" : "AM";
  const hour = hours % 12 || 12;
  return `${String(hour).padStart(2, "0")}:${minutesPart ?? "00"} ${suffix}`;
}

export default function SetupPage() {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [pdf, setPdf] = useState<UploadedPdf | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [days, setDays] = useState(7);
  const [morning, setMorning] = useState(true);
  const [evening, setEvening] = useState(true);
  const [customEnabled, setCustomEnabled] = useState(false);
  const [customTime, setCustomTime] = useState("18:00");

  const pagesPerDay = pdf ? Math.max(1, Math.ceil(pdf.pages / days)) : 0;

  const notifications = [
    morning ? "09:00 AM" : null,
    evening ? "08:30 PM" : null,
    customEnabled ? formatTime(customTime) : null,
  ].filter((value): value is string => Boolean(value));

  async function handleFile(file: File | undefined) {
    if (!file) return;
    const isPdf =
      file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");
    if (!isPdf) {
      toast.error("Please choose a PDF file", {
        description: "PaperZen currently supports text-based PDF documents.",
      });
      return;
    }

    setIsUploading(true);
    try {
      const uploaded = await uploadPdf(file);
      setPdf(uploaded);
      toast.success("PDF attached", {
        description: `${uploaded.name} · ${uploaded.sizeLabel}`,
      });
    } catch {
      toast.error("Upload failed. Please try again.");
    } finally {
      setIsUploading(false);
    }
  }

  function handleDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setIsDragging(false);
    void handleFile(event.dataTransfer.files?.[0]);
  }

  async function handleSample() {
    setIsUploading(true);
    try {
      const sample = loadSamplePdf();
      setPdf(sample);
      toast.success("Sample PDF loaded", {
        description: "Machine_Learning_Notes.pdf · 2.4 MB",
      });
    } finally {
      setIsUploading(false);
    }
  }

  function handleRemove() {
    setPdf(null);
    if (inputRef.current) inputRef.current.value = "";
    toast("Attachment removed", {
      description: "Choose another PDF or reload the sample.",
    });
  }

  function handleDownload() {
    if (pdf?.downloadUrl) {
      const anchor = document.createElement("a");
      anchor.href = pdf.downloadUrl;
      anchor.download = pdf.name;
      anchor.click();
      return;
    }
    toast.success("Sample PDF ready", {
      description: "In the full app this downloads your attached document.",
    });
  }

  async function handleGenerate() {
    if (!pdf) {
      toast.error("Add a PDF to generate a study plan", {
        description: "Drop a file above or load the sample to continue.",
      });
      return;
    }
    if (notifications.length === 0) {
      toast.error("Choose at least one reminder time");
      return;
    }

    setIsGenerating(true);
    try {
      const plan = await generateStudyPlan({
        file: pdf,
        targetDays: days,
        notifications,
      });
      savePlan(plan);
      toast.success("Study plan generated", {
        description: `${days} days · ${pagesPerDay} pages/day`,
      });
      router.push("/study");
    } catch {
      toast.error("Could not generate the plan. Please try again.");
      setIsGenerating(false);
    }
  }

  function handleLogout() {
    clearSession();
    toast("Signed out", { description: "See you next study session." });
    router.push("/login");
  }

  function handleTestReminder() {
    toast.success("Reminder preview", {
      description: `Time to study Machine Learning Notes${
        notifications[0] ? ` · next at ${notifications[0]}` : ""
      }`,
      icon: <Bell className="size-4" aria-hidden="true" />,
    });
  }

  return (
    <div className="flex min-h-svh flex-col">
      <header className="border-b border-slate-200 bg-white/85 backdrop-blur">
        <div className="mx-auto flex w-full max-w-5xl items-center justify-between gap-4 px-5 py-4 sm:px-8">
          <PaperZenBrand href="/setup" />
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-2 rounded-full border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition hover:border-slate-400 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
          >
            <LogOut className="size-4" aria-hidden="true" />
            Logout
          </button>
        </div>
      </header>

      <main className="flex-1 px-5 py-8 sm:px-8 sm:py-12">
        <div className="mx-auto w-full max-w-2xl">
          <div className="mb-7">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="inline-flex items-center gap-2 rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
                <Sparkles className="size-3.5" aria-hidden="true" />
                Step 1 of 2: Configure Study Plan
              </span>
              <div className="flex items-center gap-2 text-xs font-medium text-slate-400">
                <span className="h-1.5 w-10 rounded-full bg-blue-600" />
                <span className="h-1.5 w-10 rounded-full bg-slate-200" />
              </div>
            </div>
            <h1 className="mt-5 text-3xl font-semibold tracking-tight text-slate-900 sm:text-4xl">
              Build your study rhythm
            </h1>
            <p className="mt-2 text-sm leading-6 text-slate-500 sm:text-base">
              Add a PDF, choose a timeline, and pick the reminders that fit your
              day. PaperZen handles the rest.
            </p>
          </div>

          <div className="mx-auto max-w-2xl rounded-[2rem] border border-slate-200 bg-white p-6 shadow-xl shadow-slate-200/60 sm:p-8">
            <section>
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-semibold text-slate-900">
                    1. Upload your PDF
                  </h2>
                  <p className="mt-0.5 text-sm text-slate-500">
                    We split it into balanced daily reading chunks.
                  </p>
                </div>
                <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                  <UploadCloud className="size-5" aria-hidden="true" />
                </span>
              </div>

              <div
                role="button"
                tabIndex={0}
                aria-label="Upload a PDF"
                onClick={() => inputRef.current?.click()}
                onKeyDown={(event) => {
                  if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    inputRef.current?.click();
                  }
                }}
                onDragOver={(event) => {
                  event.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={handleDrop}
                className={cn(
                  "mt-4 flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-5 py-8 text-center transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500",
                  isDragging
                    ? "border-blue-500 bg-blue-50"
                    : "border-slate-300 bg-slate-50/70 hover:border-blue-400 hover:bg-blue-50/40",
                )}
              >
                <span className="flex size-12 items-center justify-center rounded-2xl bg-white text-blue-600 shadow-sm ring-1 ring-slate-200">
                  {isUploading ? (
                    <Loader2 className="size-6 animate-spin" aria-hidden="true" />
                  ) : (
                    <UploadCloud className="size-6" aria-hidden="true" />
                  )}
                </span>
                <p className="mt-3 text-sm font-semibold text-slate-800">
                  {isUploading ? "Reading your PDF..." : "Drag & drop your PDF here"}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  or click to browse · PDF up to 50 MB
                </p>
              </div>

              <input
                ref={inputRef}
                type="file"
                accept="application/pdf,.pdf"
                className="hidden"
                onChange={(event) => void handleFile(event.target.files?.[0])}
              />

              <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => void handleSample()}
                  className="inline-flex items-center gap-2 rounded-full border border-blue-200 bg-blue-50 px-4 py-2 text-sm font-semibold text-blue-700 transition hover:border-blue-300 hover:bg-blue-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                >
                  <FileText className="size-4" aria-hidden="true" />
                  Load Sample PDF
                </button>
                <span className="text-xs text-slate-400">
                  Machine_Learning_Notes.pdf · 2.4 MB
                </span>
              </div>

              {pdf && (
                <div className="mt-4">
                  <Attachment>
                    <AttachmentMedia />
                    <AttachmentContent>
                      <AttachmentTitle>{pdf.name}</AttachmentTitle>
                      <AttachmentDescription>
                        <span>{pdf.type}</span>
                        <span aria-hidden="true">·</span>
                        <span>{pdf.sizeLabel}</span>
                        <span aria-hidden="true">·</span>
                        <span>{pdf.pages} pages</span>
                      </AttachmentDescription>
                    </AttachmentContent>
                    <div className="flex shrink-0 items-center gap-1">
                      <AttachmentDownloadAction onClick={handleDownload} />
                      <AttachmentRemoveAction onClick={handleRemove} />
                    </div>
                  </Attachment>
                </div>
              )}
            </section>

            <div className="my-7 h-px bg-slate-100" />

            <section>
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-semibold text-slate-900">
                    2. Target completion
                  </h2>
                  <p className="mt-0.5 text-sm text-slate-500">
                    Drag the timeline from 1 to 30 days.
                  </p>
                </div>
                <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                  <CalendarDays className="size-5" aria-hidden="true" />
                </span>
              </div>

              <div className="mt-4 rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-baseline gap-2">
                    <span className="text-3xl font-semibold tracking-tight text-slate-900">
                      {days}
                    </span>
                    <span className="text-sm font-medium text-slate-500">
                      {days === 1 ? "day" : "days"}
                    </span>
                  </div>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-600 px-3 py-1 text-xs font-semibold text-white shadow-sm shadow-blue-600/20">
                    <Gauge className="size-3.5" aria-hidden="true" />
                    {pdf ? `${pagesPerDay} pages/day` : "Add a PDF for pages/day"}
                  </span>
                </div>

                <input
                  type="range"
                  min={1}
                  max={30}
                  step={1}
                  value={days}
                  onChange={(event) => setDays(Number(event.target.value))}
                  aria-label="Target completion days"
                  className="mt-4 h-2 w-full cursor-pointer appearance-none rounded-full bg-slate-200 accent-blue-600"
                />
                <div className="mt-2 flex justify-between text-[11px] font-medium text-slate-400">
                  <span>1 day</span>
                  <span>15 days</span>
                  <span>30 days</span>
                </div>

                <div className="mt-4 flex flex-wrap gap-2">
                  {dayPresets.map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setDays(preset)}
                      className={cn(
                        "rounded-full border px-3.5 py-1.5 text-xs font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500",
                        days === preset
                          ? "border-blue-600 bg-blue-600 text-white"
                          : "border-slate-200 bg-white text-slate-600 hover:border-blue-200 hover:text-blue-700",
                      )}
                    >
                      {preset} Days
                    </button>
                  ))}
                </div>

                <p className="mt-3 text-xs leading-5 text-slate-500">
                  {pdf
                    ? `~${pagesPerDay} pages/day to finish ${pdf.pages} pages in ${days} ${
                        days === 1 ? "day" : "days"
                      }.`
                    : "Load the sample PDF to preview your pages/day estimate."}
                </p>
              </div>
            </section>

            <div className="my-7 h-px bg-slate-100" />

            <section>
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-semibold text-slate-900">
                    3. Daily notification time
                  </h2>
                  <p className="mt-0.5 text-sm text-slate-500">
                    Pick one or more friendly nudges.
                  </p>
                </div>
                <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                  <Clock className="size-5" aria-hidden="true" />
                </span>
              </div>

              <div className="mt-4 space-y-2.5">
                <ToggleRow
                  icon={<Volume2 className="size-4" aria-hidden="true" />}
                  label="Morning focus"
                  time="09:00 AM"
                  checked={morning}
                  onChange={() => setMorning((current) => !current)}
                />
                <ToggleRow
                  icon={<Bell className="size-4" aria-hidden="true" />}
                  label="Evening review"
                  time="08:30 PM"
                  checked={evening}
                  onChange={() => setEvening((current) => !current)}
                />
                <div className="rounded-2xl border border-slate-200 bg-white p-3.5">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <span className="flex size-9 items-center justify-center rounded-xl bg-slate-100 text-slate-500">
                        <Clock className="size-4" aria-hidden="true" />
                      </span>
                      <div>
                        <p className="text-sm font-semibold text-slate-800">
                          Custom time
                        </p>
                        <p className="text-xs text-slate-500">
                          Your own study moment
                        </p>
                      </div>
                    </div>
                    <Switch
                      checked={customEnabled}
                      onChange={() => setCustomEnabled((current) => !current)}
                      label="Enable custom reminder time"
                    />
                  </div>
                  <input
                    type="time"
                    value={customTime}
                    onChange={(event) => setCustomTime(event.target.value)}
                    disabled={!customEnabled}
                    aria-label="Custom notification time"
                    className="mt-3 h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm font-semibold text-slate-700 outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 disabled:cursor-not-allowed disabled:opacity-50"
                  />
                </div>
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-slate-50 px-4 py-3">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                    Live preview
                  </p>
                  <p className="mt-0.5 text-sm font-medium text-slate-700">
                    {notifications.length
                      ? notifications.join(" · ")
                      : "No reminders selected"}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleTestReminder}
                  className="inline-flex items-center gap-2 rounded-full border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition hover:border-slate-400 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                >
                  <Bell className="size-4" aria-hidden="true" />
                  Test Reminder
                </button>
              </div>
            </section>

            <div className="mt-7">
              {isGenerating ? (
                <div
                  role="status"
                  aria-live="polite"
                  className="rounded-2xl border border-blue-100 bg-blue-50/60 p-5"
                >
                  <div className="flex items-center gap-3">
                    <span className="flex size-10 items-center justify-center rounded-full bg-white text-blue-600 shadow-sm">
                      <Loader2 className="size-5 animate-spin" aria-hidden="true" />
                    </span>
                    <div>
                      <p className="text-sm font-semibold text-blue-800">
                        Splitting PDF & scheduling reminders...
                      </p>
                      <p className="text-xs text-blue-600/80">
                        Building your day-by-day study roadmap.
                      </p>
                    </div>
                  </div>
                  <div className="mt-4 space-y-2">
                    <div className="h-2.5 w-full animate-pulse rounded-full bg-blue-200/70" />
                    <div className="h-2.5 w-4/5 animate-pulse rounded-full bg-blue-200/70" />
                    <div className="h-2.5 w-2/3 animate-pulse rounded-full bg-blue-200/70" />
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => void handleGenerate()}
                  className="inline-flex h-14 w-full items-center justify-center gap-2 rounded-full bg-blue-600 px-6 text-base font-semibold text-white shadow-lg shadow-blue-600/20 transition hover:bg-blue-700 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-blue-500/30"
                >
                  Generate Study Plan
                  <ChevronRight className="size-5" aria-hidden="true" />
                </button>
              )}
              <p className="mt-3 text-center text-xs text-slate-400">
                Takes about 1.5 seconds in demo mode. Your attachments stay on
                this device.
              </p>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

type ToggleRowProps = {
  icon: ReactNode;
  label: string;
  time: string;
  checked: boolean;
  onChange: () => void;
};

function ToggleRow({ icon, label, time, checked, onChange }: ToggleRowProps) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-3.5">
      <div className="flex items-center gap-3">
        <span className="flex size-9 items-center justify-center rounded-xl bg-slate-100 text-slate-500">
          {icon}
        </span>
        <div>
          <p className="text-sm font-semibold text-slate-800">{label}</p>
          <p className="text-xs text-slate-500">{time}</p>
        </div>
      </div>
      <Switch
        checked={checked}
        onChange={onChange}
        label={`Toggle ${label} reminder`}
      />
    </div>
  );
}

type SwitchProps = {
  checked: boolean;
  onChange: () => void;
  label: string;
};

function Switch({ checked, onChange, label }: SwitchProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={onChange}
      className={cn(
        "relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2",
        checked ? "bg-blue-600" : "bg-slate-300",
      )}
    >
      <span
        className={cn(
          "inline-block size-5 transform rounded-full bg-white shadow-sm transition-transform",
          checked ? "translate-x-[22px]" : "translate-x-0.5",
        )}
      />
    </button>
  );
}
