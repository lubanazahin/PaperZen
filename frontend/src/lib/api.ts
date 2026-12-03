import {
  MOCK_STUDY_PLAN,
  SAMPLE_PDF,
  buildMockRoadmap,
  type StudyPlan,
  type UploadedPdf,
} from "@/lib/mock-data";
import { formatBytes } from "@/lib/utils";

const API_URL = process.env.NEXT_PUBLIC_API_URL;

export type AuthProvider = "password" | "google";

export type Session = {
  token: string;
  user: {
    name: string;
    email: string;
    provider: AuthProvider;
  };
  demo: boolean;
};

export type GeneratePlanInput = {
  file: UploadedPdf | null;
  targetDays: number;
  notifications: string[];
};

type BackendAuthResponse = {
  token: string;
  user: {
    id?: string;
    name: string;
    email: string;
    role?: string;
  };
};

type BackendPortion = {
  dayNumber: number;
  pageStart: number;
  pageEnd: number;
  status: "pending" | "in-progress" | "completed";
  notes?: {
    summary?: string;
    keyPoints?: string[];
  };
};

type BackendCreatePlanResponse = {
  plan: {
    _id: string;
    title: string;
    totalPages: number;
    daysToFinish: number;
  };
  dailyPortions: BackendPortion[];
};

let pendingPdfFile: File | null = null;

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const normalizeBaseUrl = (url: string) => url.replace(/\/$/, "");

function to24HourTime(label?: string): string {
  if (!label) return "08:30";
  const match = label.trim().match(/^(\d{1,2}):(\d{2})(?:\s*(AM|PM))?$/i);
  if (!match) return "08:30";
  let hours = Number(match[1]);
  const minutes = match[2];
  const meridiem = match[3]?.toUpperCase();
  if (meridiem === "PM" && hours < 12) hours += 12;
  if (meridiem === "AM" && hours === 12) hours = 0;
  return `${String(hours).padStart(2, "0")}:${minutes}`;
}

function demoSession(email: string, provider: AuthProvider): Session {
  return {
    token: `demo.jwt.${Date.now()}`,
    user: {
      name: email.split("@")[0] || "Study Explorer",
      email,
      provider,
    },
    demo: true,
  };
}

async function tryRequest<T>(path: string, init: RequestInit): Promise<T | null> {
  if (!API_URL) return null;

  try {
    const response = await fetch(`${normalizeBaseUrl(API_URL)}${path}`, {
      ...init,
      headers: { "Content-Type": "application/json", ...(init.headers ?? {}) },
      cache: "no-store",
    });
    if (!response.ok) return null;
    return (await response.json()) as T;
  } catch {
    return null;
  }
}

export async function loginWithEmail(
  email: string,
  password: string,
): Promise<Session> {
  const remote = await tryRequest<BackendAuthResponse>("/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });
  if (remote?.token && remote.user) {
    return {
      token: remote.token,
      user: {
        name: remote.user.name,
        email: remote.user.email,
        provider: "password",
      },
      demo: false,
    };
  }

  await wait(350);
  return demoSession(email || "student@paperzen.app", "password");
}

export async function loginWithGoogle(email = "student@paperzen.app"): Promise<Session> {
  const cleanEmail = email.trim() || "student@paperzen.app";
  const remote = await tryRequest<BackendAuthResponse>("/users/sync", {
    method: "POST",
    body: JSON.stringify({
      uid: `google:${cleanEmail}`,
      email: cleanEmail,
      name: cleanEmail.split("@")[0] || "Student",
    }),
  });
  if (remote?.token && remote.user) {
    return {
      token: remote.token,
      user: {
        name: remote.user.name,
        email: remote.user.email,
        provider: "google",
      },
      demo: false,
    };
  }

  await wait(350);
  return demoSession(cleanEmail, "google");
}

export function loadSamplePdf(): UploadedPdf {
  pendingPdfFile = null;
  return { ...SAMPLE_PDF };
}

export async function uploadPdf(file: File | null): Promise<UploadedPdf> {
  await wait(250);

  if (!file) return loadSamplePdf();

  pendingPdfFile = file;

  return {
    name: file.name,
    sizeLabel: formatBytes(file.size),
    sizeBytes: file.size,
    type: "PDF",
    pages: Math.max(1, Math.round(file.size / 24_000)),
    downloadUrl: URL.createObjectURL(file),
  };
}

export async function generateStudyPlan(
  input: GeneratePlanInput,
): Promise<StudyPlan> {
  const session = readSession();
  const hasRealSession = Boolean(
    API_URL && session && !session.demo && !session.token.startsWith("demo."),
  );

  if (API_URL && hasRealSession && session) {
    try {
      const startDate = new Date().toLocaleDateString("en-CA");
      const notifyTime = to24HourTime(input.notifications[0]);
      const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
      const title = (input.file?.name || "Study Plan").replace(/\.pdf$/i, "");

      let response: Response;
      if (pendingPdfFile) {
        const formData = new FormData();
        formData.append("file", pendingPdfFile);
        formData.append("title", title);
        formData.append("daysToFinish", String(input.targetDays));
        formData.append("startDate", startDate);
        formData.append("notifyTime", notifyTime);
        formData.append("timezone", timezone);

        response = await fetch(`${normalizeBaseUrl(API_URL)}/plans`, {
          method: "POST",
          headers: { Authorization: `Bearer ${session.token}` },
          body: formData,
        });
      } else {
        response = await fetch(`${normalizeBaseUrl(API_URL)}/plans`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${session.token}`,
          },
          body: JSON.stringify({
            title,
            totalPages: input.file?.pages || SAMPLE_PDF.pages,
            daysToFinish: input.targetDays,
            startDate,
            notifyTime,
            timezone,
          }),
        });
      }

      if (response.ok) {
        const created = (await response.json()) as BackendCreatePlanResponse;
        const firstDay = created.dailyPortions[0];
        const fileMeta = input.file ?? loadSamplePdf();
        const actualPages = created.plan.totalPages || fileMeta.pages;

        return {
          ...MOCK_STUDY_PLAN,
          id: created.plan._id,
          file: { ...fileMeta, pages: actualPages },
          targetDays: created.plan.daysToFinish,
          pagesPerDay: Math.max(
            1,
            Math.ceil(actualPages / Math.max(1, created.plan.daysToFinish)),
          ),
          notifications: input.notifications.length
            ? input.notifications
            : MOCK_STUDY_PLAN.notifications,
          generatedAt: new Date().toISOString(),
          currentDay: 1,
          progress: 0,
          notes: {
            title: created.plan.title,
            keyConcepts:
              firstDay?.notes?.keyPoints?.length
                ? firstDay.notes.keyPoints
                : MOCK_STUDY_PLAN.notes.keyConcepts,
            summary:
              firstDay?.notes?.summary ||
              `Plan created with ${created.dailyPortions.length} daily portions. AI study notes generate automatically in the background when LLM_API_KEY is configured.`,
          },
          roadmap: created.dailyPortions.map((portion) => ({
            day: portion.dayNumber,
            pageRange: `Pages ${portion.pageStart}–${portion.pageEnd}`,
            topics: portion.notes?.keyPoints?.slice(0, 3) || [
              `Day ${portion.dayNumber} reading`,
            ],
            completed: portion.status === "completed",
          })),
        };
      }
    } catch {
      // Fall through to local demo fallback.
    }
  }

  await wait(1200);

  const file = input.file ?? loadSamplePdf();
  const pagesPerDay = Math.max(1, Math.ceil(file.pages / input.targetDays));

  return {
    ...MOCK_STUDY_PLAN,
    id: `plan_${Date.now()}`,
    file,
    targetDays: input.targetDays,
    pagesPerDay,
    notifications: input.notifications.length
      ? input.notifications
      : MOCK_STUDY_PLAN.notifications,
    generatedAt: new Date().toISOString(),
    roadmap: buildMockRoadmap(input.targetDays),
  };
}

export function saveSession(session: Session) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem("paperzen:session", JSON.stringify(session));
}

export function readSession(): Session | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem("paperzen:session");
    return raw ? (JSON.parse(raw) as Session) : null;
  } catch {
    return null;
  }
}

export function clearSession() {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem("paperzen:session");
}

export function savePlan(plan: StudyPlan) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem("paperzen:plan", JSON.stringify(plan));
  window.dispatchEvent(new Event("paperzen:plan"));
}

export function readPlan(): StudyPlan | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem("paperzen:plan");
    return raw ? (JSON.parse(raw) as StudyPlan) : null;
  } catch {
    return null;
  }
}
