# AGENTS.md — PaperZen Frontend & UI Blueprint

## Role & Execution Mode
You are an autonomous Principal UI/UX Designer and Senior Frontend Architect building **PaperZen** (an AI-powered PDF study roadmap & smart notification scheduler). Build clean, modular, error-free Next.js components without asking unnecessary follow-up questions.

## 1. Strict Tech Stack
- **Framework:** Next.js (App Router) + TypeScript
- **Styling & UI:** Tailwind CSS + Shadcn UI primitives (`@/components/ui/*`)
- **Icons:** `lucide-react` ONLY (hoist static JSX icon literals when using custom attachment patterns)
- **Notifications:** `sonner` for toast alerts & live notification previews
- **Charts/Progress:** `recharts` or clean Shadcn `Progress` bars

## 2. Screen-by-Screen UI Specifications

### A. Login & Landing Screen (`/login` — Inspired by Reference Split Hero Layout)
- **STRICT BRANDING RULE:** NEVER include any LinkedIn logo, icon, or "LinkedIn" text anywhere. Replace top-left branding with **PaperZen** (`BookOpenCheck` or `Sparkles` Lucide icon + bold `PaperZen` wordmark).
- **Top Navbar:** Left: PaperZen brand logo. Right: subtle nav links (`Features`, `Study Plans`, `Reminders`) + `Join now` ghost button + `Sign in` pill outline button (`rounded-full`).
- **2-Column Hero Section:**
  - **Left Column (Auth Form):**
    - Large welcoming heading (`text-4xl lg:text-5xl font-light tracking-tight text-slate-800`): *"Welcome to your smart study workspace"*
    - **JWT Auth Form:** Stacked clean inputs for Email (`Email or phone number`) and Password (with inline `"Show"` / `"Hide"` toggle button inside the field), `"Forgot password?"` link, and a full-width pill-shaped (`rounded-full`) primary **"Sign in"** button (`bg-blue-600 hover:bg-blue-700`).
    - **Divider:** Horizontal line with centered `"or"`.
    - **Firebase Google Auth:** Full-width pill-shaped (`rounded-full`) outline button: **"Sign in with Google"** (with official multi-color Google SVG icon) + a 1-click **"Try Instant Demo"** shortcut link below for hackathon judges.
  - **Right Column (Illustration / Visual Preview):** Clean minimalist study/reading vector illustration or floating interactive preview card showing a sample daily PDF study streak.
- **Bottom Quick-Explore Section:** Light gray/stone band (`bg-slate-50`) with *"Explore study templates & goals"* on the left and clickable rounded-full topic pills on the right (e.g., `Exam Prep`, `Research Papers`, `7-Day Sprint`, `14-Day Deep Dive`, `Daily Reminders`).

### B. PDF Upload & Attachment Chip Pattern (`/components/ui/attachment.tsx` & Setup Wizard)
- Create a reusable `@/components/ui/attachment.tsx` component supporting `Attachment`, `AttachmentMedia`, `AttachmentContent`, `AttachmentTitle`, `AttachmentDescription`, `AttachmentActions`, and `AttachmentAction` (`type="button"` explicitly set inside forms).
- Use hoisted static `lucide-react` icons (`FileTextIcon`, `DownloadIcon`, `Trash2Icon`).
- When a user uploads or selects a PDF, display it using this exact **Attachment Chip** pattern showing filename (e.g., `machine-learning-notes.pdf`), file type (`PDF`), dot separator, and file size (`1.9 MB`), plus quick preview/remove/download action buttons.
- **Study Goal Controls (Below PDF Attachment):**
  1. **Target Completion Days:** Quick pill presets (`3 Days`, `7 Days`, `14 Days`, `30 Days`) + custom slider/number input. Dynamically calculate and show a live badge: *"~X pages/day to finish on time"*.
  2. **Notification Schedule:** Clean time picker (e.g., `08:00 PM`), frequency selector (`Daily`, `Morning & Evening`, `Weekdays`), and a **"Test Reminder Toast"** button (`type="button"`) that triggers a live `sonner` notification preview for judges.

### C. Daily Study Roadmap Dashboard (`/dashboard`)
- Top summary row: Uploaded PDF Attachment chip, Overall Completion %, Target Days Left, and Next Scheduled Notification badge.
- Day-by-Day Roadmap Cards (`Day 1`, `Day 2`, ...): Page range badges (`Pages 1–18`), key AI-extracted topics, completion checkboxes, and quick PDF download/open action.

## 3. Mandatory 4-State UX & Demo Safety Net
- **Empty State:** Clean dashed PDF dropzone + **"Load Sample PDF (1.9 MB)"** 1-click demo button.
- **Loading State:** 1.2s pulsing `Skeleton` loader ("Splitting PDF & scheduling reminders...") on submit.
- **Offline Mock Fallback:** Store rich mock data in `/lib/mock-data.ts`. Centralize backend calls (`JWT` login, `Firebase` auth stub, PDF upload) in `/lib/api.ts` using `NEXT_PUBLIC_API_URL` with automatic fallback to mock data so the demo NEVER crashes.

## 4. Verification Loop
- Ensure `@/components/ui/attachment.tsx` exists before importing it anywhere so TypeScript never throws module-not-found errors.
- Run `npx tsc --noEmit` after generating files and fix all TypeScript or missing import issues automatically.
