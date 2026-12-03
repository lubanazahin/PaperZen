# PaperZen

**Read smarter. Study deeper.**  
PaperZen is a full-stack Progressive Web App (PWA) for Android and web that splits text-based PDFs into word-balanced daily study plans, generates study notes and MCQ quizzes locally in pure JavaScript (no external LLM API key required), tracks completion streaks, and delivers scheduled Web Push reminders.

---

## Features

- **Unified Authentication:** Email/password (bcrypt + JWT) and Firebase OAuth (Google/GitHub) synced to MongoDB (`/api/users/sync`) with a single JWT session.
- **Smart PDF Study Planner:** Extracts text page-by-page (`pdf-parse`), rejects scanned/image-only PDFs, and balances daily portions by word count across your target days.
- **Zero-Key Local Study Notes & Quizzes:** Generates summaries, key points, important terms, review questions, and fill-in-the-blank MCQ quizzes directly in Node.js (`backend/services/aiService.js`) with no external AI billing or API key required.
- **Progress, Streak & Rebalancing:** Tracks completion percentage and timezone-aware daily streaks (`luxon`), with one-click schedule rebalancing (`POST /api/plans/:id/redistribute`) for unfinished portions.
- **Scheduled Web Push Reminders & Android PWA:** Supports multiple daily reminder slots plus a custom time picker, local 1-minute scheduler + `/api/cron/send-due` endpoint, offline shell caching (`public/sw.js`), and Android Chrome `beforeinstallprompt` install support.

---

## Tech Stack

- **Frontend:** React 19, Vite, React Router DOM, Firebase Auth
- **Backend:** Express 5, Mongoose / MongoDB Atlas, Multer (10 MB memory upload), `pdf-parse`, Zod, Luxon, `web-push`, Helmet, CORS, `express-rate-limit`
- **PWA & Deploy:** Web App Manifest + Service Worker (`public/manifest.webmanifest`, `public/sw.js`), single-origin production serving via `backend/server.js`, `render.yaml`, and `vercel.json`

---

## Project Structure

```text
Paperzen/
├── api/
│   └── index.js                  # Vercel serverless Express entry
├── backend/
│   ├── config/db.js              # Idempotent MongoDB Atlas connection
│   ├── controllers/
│   │   ├── authController.js     # Register, login, JWT signing
│   │   ├── dayController.js      # Day detail, quiz, mark-done, retry notes
│   │   └── planController.js     # PDF upload, plan CRUD, redistribute
│   ├── middleware/
│   │   ├── authMiddleware.js     # Bearer JWT verification
│   │   ├── schemas.js            # Zod request schemas
│   │   ├── upload.js             # Multer PDF upload (10 MB max)
│   │   └── validate.js           # Zod validation middleware
│   ├── models/                   # User, Plan, DailyPortion, Quiz, PushSubscription
│   ├── routes/                   # authRoutes, userRoutes, planRoutes, dayRoutes, pushRoutes, cronRoutes
│   ├── services/
│   │   ├── aiService.js          # Local extractive note & MCQ quiz generator
│   │   ├── pdfService.js         # Page-wise PDF text extraction
│   │   ├── plannerService.js     # Word-count-based day splitter
│   │   └── pushService.js        # VAPID Web Push delivery
│   ├── utils/streak.js           # Percent & timezone-aware streak helpers
│   └── server.js                 # Express app, local minute scheduler, static dist serving
├── public/
│   ├── manifest.webmanifest      # PWA manifest
│   ├── sw.js                     # Offline cache + Android push & notificationclick handlers
│   ├── offline.html              # Offline fallback page
│   ├── icon-192.png
│   └── icon-512.png
├── src/
│   ├── api/api.js                # Frontend HTTP client
│   ├── components/               # Home, Navbar, Register
│   ├── firebase/firebase.config.js
│   ├── pages/                    # Login, Dashboard, CreatePlan, PlanDetail, DayStudy, StudyDashboard
│   ├── providers/                # AuthProvider + auth-context
│   ├── utils/                    # push.js, installPrompt.js
│   ├── App.jsx
│   ├── index.css
│   └── main.jsx
├── package.json
├── render.yaml
├── vercel.json
└── vite.config.js
```

---

## Environment Variables

Create a `.env` file in the project root:

```env
PORT=5000
MONGODB_URI=your_mongodb_atlas_connection_string
JWT_SECRET=your_long_random_jwt_secret
JWT_EXPIRES_IN=7d

VAPID_PUBLIC=your_vapid_public_key
VAPID_PRIVATE=your_vapid_private_key
VAPID_EMAIL=mailto:admin@paperzen.app
CRON_SECRET=your_random_cron_secret
```

Generate fresh VAPID keys if needed:

```bash
npx web-push generate-vapid-keys
```

---

## Local Development

Install dependencies:

```bash
npm install
```

Run both Vite frontend (`http://localhost:5173`) and Express backend (`http://localhost:5000`) together:

```bash
npm run dev
```

Other useful scripts:

```bash
npm run start:all # Same as npm run dev (Vite + Express backend)
npm run client    # Vite dev server only (proxies /api -> localhost:5000)
npm run server    # Express backend with nodemon
npm run build     # Production frontend build into dist/
npm start         # Production single-origin server (serves dist/ + /api/*)
npm run lint      # ESLint check
```

---

## API Endpoints

| Group | Method & Path | Auth | Description |
|---|---|---|---|
| **Health** | `GET /api/health` | Public | Server health check |
| **Auth** | `POST /api/auth/register` | Public | Register user & return JWT |
| **Auth** | `POST /api/auth/login` | Public | Login user & return JWT (rate-limited) |
| **Users** | `POST /api/users/sync` | Public | Sync Firebase/OAuth user & return JWT |
| **Users** | `GET /api/users/me` | JWT | Get current user profile |
| **Plans** | `POST /api/plans` | JWT | Upload PDF (`file` or `pdf`) & create study plan |
| **Plans** | `GET /api/plans` | JWT | List user's plans with `progressPercent` |
| **Plans** | `GET /api/plans/:id` | JWT | Get single plan + `dailyPortions` + `progress` |
| **Plans** | `GET /api/plans/:id/days` | JWT | List daily portions for a plan |
| **Plans** | `GET /api/plans/:id/today` | JWT | Get today's portion in plan timezone |
| **Plans** | `PATCH /api/plans/:id` | JWT | Update plan settings |
| **Plans** | `POST /api/plans/:id/redistribute` | JWT | Rebalance remaining undone pages from today |
| **Plans** | `DELETE /api/plans/:id` | JWT | Delete plan and all daily portions |
| **Days** | `GET /api/days/:id` | JWT | Get day portion, notes, and quiz |
| **Days** | `PATCH /api/days/:id` | JWT | Update day notes, time, or status |
| **Days** | `POST /api/days/:id/done` | JWT | Mark day done & return updated `percent` + `streak` |
| **Days** | `POST /api/days/:id/generate-notes` | JWT | Generate/regenerate notes for a day portion |
| **Push** | `GET /api/push/vapid-public-key` | Public | Fetch VAPID public key |
| **Push** | `POST /api/push/subscribe` | JWT | Save browser push subscription |
| **Push** | `DELETE /api/push/unsubscribe` | JWT | Remove push subscription |
| **Cron** | `POST /api/cron/send-due` | `x-cron-secret` | Trigger due push notifications |

---

## Production Deployment (Android PWA)

### Option A: Render (Recommended — 10 MB PDFs + exact 1-minute scheduler)
1. Push this repository to GitHub.
2. Create a new **Blueprint** or **Web Service** on Render using [render.yaml](render.yaml):
   - **Build Command:** `npm ci && npm run build`
   - **Start Command:** `npm start`
3. Set `MONGODB_URI`, `VAPID_PUBLIC`, and `VAPID_PRIVATE` in Render environment variables (`JWT_SECRET` and `CRON_SECRET` auto-generate).
4. *(Optional if using Render free tier where idle instances sleep)*: schedule a free 1-minute job on `cron-job.org` to `POST https://<your-app>.onrender.com/api/cron/send-due` with header `x-cron-secret: <CRON_SECRET>`.

### Option B: Vercel
1. Link the project to Vercel using [vercel.json](vercel.json) and [api/index.js](api/index.js).
2. Add the same environment variables in Vercel Project Settings. *(Note: Vercel Serverless Functions cap request payloads at 4.5 MB.)*

### Post-Deploy Checklist for Android Users
- **Firebase Console → Authentication → Settings → Authorized domains:** Add your live HTTPS domain so Google/GitHub login works.
- **MongoDB Atlas → Network Access:** Allow `0.0.0.0/0` (or your host's outbound IPs).
- Open the live HTTPS URL in **Chrome for Android**, tap **Install App** (or Chrome menu → *Install app*), and tap **Allow** when prompted for Notifications.
