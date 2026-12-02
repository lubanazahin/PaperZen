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

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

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
    const response = await fetch(`${API_URL.replace(/\/$/, "")}${path}`, {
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
  const remote = await tryRequest<Session>("/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });
  if (remote) return remote;

  await wait(350);
  return demoSession(email || "student@paperzen.app", "password");
}

export async function loginWithGoogle(email = "student@paperzen.app"): Promise<Session> {
  const remote = await tryRequest<Session>("/auth/google", {
    method: "POST",
    body: JSON.stringify({ email, provider: "google" }),
  });
  if (remote) return remote;

  await wait(350);
  return demoSession(email, "google");
}

export function loadSamplePdf(): UploadedPdf {
  return { ...SAMPLE_PDF };
}

export async function uploadPdf(file: File | null): Promise<UploadedPdf> {
  if (file && API_URL) {
    try {
      const formData = new FormData();
      formData.append("file", file);
      const response = await fetch(`${API_URL.replace(/\/$/, "")}/pdf/upload`, {
        method: "POST",
        body: formData,
      });
      if (response.ok) {
        const uploaded = (await response.json()) as UploadedPdf;
        return uploaded;
      }
    } catch {
      // Fall through to the local demo result.
    }
  }

  await wait(400);

  if (!file) return loadSamplePdf();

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
  const remote = await tryRequest<StudyPlan>("/study/generate", {
    method: "POST",
    body: JSON.stringify({
      fileName: input.file?.name,
      targetDays: input.targetDays,
      notifications: input.notifications,
    }),
  });
  if (remote) return remote;

  await wait(1500);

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
