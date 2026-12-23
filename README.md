# Krikbuzz Live

A real-time live cricket match centre built with a Next.js 14 frontend (PWA), Node.js/Express + WebSocket backend with an always-live ball simulator, FastAPI AI service (Groq LLM with deterministic rule-based fallbacks), MongoDB persistence, and optional Redis pub/sub scaling.

---

## Project Structure

```text
krikbuzz/
├── ai/
│   ├── main.py                  # FastAPI AI service (Groq + deterministic fallbacks)
│   ├── requirements.txt         # Production Python dependencies
│   ├── requirements-dev.txt     # Test dependencies
│   └── test_ai.py               # Pytest suite exercising fallback handlers
├── server/
│   ├── index.js                 # Express API, ws hub, simulator, Redis pub/sub
│   ├── lib.js                   # Pure scoring/over helpers (bucketOf, overStr, pointsFor)
│   ├── package.json             # Node dependencies & scripts
│   ├── .env.example             # Environment variable template
│   └── test/
│       ├── unit.test.js         # Node unit tests for lib.js
│       └── contract.test.js     # End-to-end API + WebSocket contract tests
├── web/
│   ├── app/
│   │   ├── layout.js            # Root layout, Google Fonts, PWA manifest, AssistantChatbot
│   │   ├── globals.css          # Tailwind base + custom scrollbar/motion utilities
│   │   ├── page.js              # Homepage (/)
│   │   ├── live/page.js         # Live Match Center desktop & mobile (/live)
│   │   ├── recap/page.js        # Innings Recap & Leaderboard (/recap)
│   │   └── auth/page.js         # Sign Up & Sign In (/auth)
│   ├── components/
│   │   ├── AppHeader.jsx        # Sticky header, live badge, wicket alert toggle, mobile drawer
│   │   ├── AppFooter.jsx        # Shared footer
│   │   ├── MobileBottomNav.jsx  # Fixed mobile bottom navigation bar
│   │   ├── DeliveryCard.jsx     # Ball-by-ball commentary delivery card
│   │   ├── PredictionPanel.jsx  # Over prediction selector + confirmation/lock state
│   │   ├── AskMatchPanel.jsx    # Grounded Q&A panel + Web Speech voice input/readout
│   │   ├── FanChatPanel.jsx     # Realtime fan chat composer & feed
│   │   └── AssistantChatbot.jsx # Floating bottom-right helper chatbot + wicket toast
│   ├── lib/
│   │   ├── AppContext.jsx       # Global state, REST/WS sync, SW registration, alerts
│   │   ├── api.js               # REST client wrapper, target & live crease calculators
│   │   └── sampleData.js        # Reconciled preview fallback data (used when API is offline)
│   ├── public/
│   │   ├── manifest.json        # PWA web app manifest
│   │   ├── sw.js                # Service worker (network-first HTML/API, push alerts)
│   │   ├── icons/icon.svg       # PWA icon
│   │   └── images/              # Editorial cricket photography (5 images)
│   ├── next.config.js
│   ├── tailwind.config.js
│   ├── postcss.config.js
│   └── package.json
├── render.yaml                  # Render Blueprint (2x API, 1x AI, Redis)
├── architecture.md              # Detailed system architecture & tradeoffs
└── README.md
```

---

## Tech Stack

- **Web Client (`web/`):** Next.js `14.2.15` (App Router), React `18.3.1`, Tailwind CSS `3.4.17`, `lucide-react` `0.468.0`, `next/font/google` (`Bebas Neue`, `Space Grotesk`, `Inter`).
- **API & Realtime Hub (`server/`):** Node.js, Express `4.19.2`, `ws` `8.18.0`, Mongoose `8.5.0`, `ioredis` `5.4.1`, `bcryptjs` `2.4.3`, `jsonwebtoken` `9.0.2`, `cors`, `dotenv`.
- **AI Service (`ai/`):** Python, FastAPI `0.115.0`, Uvicorn `0.30.6`, `httpx` `0.27.2`, Groq OpenAI-compatible API (default model `llama-3.1-8b-instant`).
- **Database & Coordination:** MongoDB (persistent storage), Redis (optional pub/sub, simulator leader election, shared chat rate limit).

---

## Features

- **Auth & Roles (`M1`):** Sign up and log in with bcrypt-hashed passwords and 7-day JWT Bearer tokens. Roles (`fan` / `admin`) are enforced server-side; signing up with `ADMIN_EMAIL` assigns the `admin` role required for `/api/matches/:id/simulate`.
- **Always-Live Match Feed (`M2`):** Ball simulator drives match `demo` every `BALL_MS` (default `2800ms`), storing each ball with an increasing integer `seq` and a denormalized scoreboard snapshot (`runs`, `wickets`, legal-ball `overs`, `runRate`).
- **Realtime WebSocket & Replay (`M3`):** Connects to `/ws?matchId=demo&since=<seq>`. Missed deliveries are replayed from MongoDB in `seq` order while live deliveries are buffered, sorted, and flushed afterward.
- **Next-Over Predictions & Leaderboard (`M4`):** Predict `0-5`, `6-10`, or `11+` runs before an over starts. Unique per `(matchId, user, innings, over)`. Scored automatically on the 6th legal ball (`10` exact, `3` adjacent, `0` otherwise). Syncs locked picks via `GET /api/matches/:id/predictions`.
- **Fan Chat with Rate Limit & Moderation (`M5`):** Realtime broadcast per match, rate-limited to `5` messages per `10` seconds (HTTP `429`), moderated via regex + AI `/moderate` (HTTP `422` when blocked).
- **Grounded AI Commentary & Q&A (`M6`):** Non-blocking per-ball commentary generated asynchronously after ball broadcast. **Ask the Match** aggregates stored MongoDB stats and instructs the LLM to quote only provided numbers or refuse unanswerable questions.
- **Responsive UI & Accessibility (`M7`):** Mobile-first layout (`/` homepage, `/live` desktop/mobile match center, `/recap` innings recap & podium/table, `/auth` forms), loading/empty/error states, skip-to-content link, `Escape` handling, arrow-key tab navigation, `aria-live` regions, `aria-invalid`/`aria-describedby` form errors.
- **Horizontal WS Scaling (`G1`):** Optional `REDIS_URL` enables pub/sub (`kb` channel), single-leader simulator lock (`kb:sim`), and shared Redis rate limiting (`rl:<uid>`).
- **AI Innings Summaries (`G2`):** When an innings ends (120 legal balls or 10 wickets), generates and stores 3 highlights plus `fours`, `sixes`, `topBatter`, and `topBowler`, broadcasts `innings_summary`, and serves `GET /api/matches/:id/summaries`.
- **Wicket Push Notifications (Bonus):** Header bell toggle requests browser `Notification` permission and fires alerts via the Service Worker on live wickets, alongside an in-app wicket toast banner.
- **Offline Scorecard PWA (Bonus):** `manifest.json` + `sw.js` (`krikbuzz-live-v2`) cache static assets/images and API responses (network-first for HTML pages and `/api/matches/*`) plus a `localStorage` scorecard snapshot (`kb_offline_scorecard`).
- **Voice Ask the Match (Bonus):** Web Speech API (`SpeechRecognition` / `webkitSpeechRecognition`) microphone input and `speechSynthesis` **Read** button inside `AskMatchPanel`.
- **Floating Assistant Chatbot:** Bottom-right `Krikbuzz Assistant` calling `POST /api/assistant` (with local FAQ/feature fallback when offline).

---

## Local Setup

### Prerequisites
- Node.js (with `npm`)
- Python 3.10+ (with `pip`)
- MongoDB (local instance or MongoDB Atlas)
- Optional: Redis (for multi-instance scaling)
- Optional: Groq API key (without `GROQ_API_KEY`, the AI service uses deterministic rule-based fallbacks)

### 1. Start the AI Service (`ai/`, port `8000`)
```bash
cd ai
pip install -r requirements.txt
# Optional: set GROQ_API_KEY and LLM_MODEL (defaults to llama-3.1-8b-instant)
uvicorn main:app --port 8000
```

### 2. Start the Backend API & Simulator (`server/`, port `4000`)
```bash
cd server
npm install
cp .env.example .env
# Edit .env with your MONGODB_URI, JWT_SECRET, ADMIN_EMAIL, AI_URL (http://localhost:8000)
# Optional: BALL_MS (default 2800), REDIS_URL, PORT (default 4000)
npm start
```

### 3. Start the Web Frontend (`web/`, port `3000`)
```bash
cd web
npm install
# Point to your API server (defaults to http://localhost:4000)
NEXT_PUBLIC_API=http://localhost:4000 npm run dev
```

For production build:
```bash
cd web
npm run build
npm start
```

> **Preview Mode:** If the backend API on `localhost:4000` is unreachable, the frontend automatically displays reconciled sample match data (or the last cached `localStorage` snapshot) with explicit **Preview Mode** / **Offline Match Data Lookup** labels. No API keys are exposed in client-side code.

---

## Environment Variables

| Service | Variable | Required | Default / Purpose |
| :--- | :--- | :--- | :--- |
| `server` | `MONGODB_URI` | Yes (prod) | `mongodb://127.0.0.1:27017/krikbuzz` |
| `server` | `JWT_SECRET` | Yes (prod) | `'dev-secret'` (use a strong secret in prod) |
| `server` | `ADMIN_EMAIL` | No | Email granted the `admin` role on signup |
| `server` | `AI_URL` | No | `http://localhost:8000` |
| `server` | `REDIS_URL` | No | Enables G1 pub/sub, leader lock & shared rate limit |
| `server` | `PORT` | No | `4000` |
| `server` | `BALL_MS` | No | `2800` (simulator interval in ms) |
| `ai` | `GROQ_API_KEY` | No | Groq API key; rule-based fallbacks run if unset |
| `ai` | `LLM_MODEL` | No | `llama-3.1-8b-instant` |
| `web` | `NEXT_PUBLIC_API` | No | `http://localhost:4000` |

---

## Testing

```bash
# Server unit tests (lib.js)
cd server && node --test test/unit.test.js

# Server contract tests (requires running API + MongoDB + AI)
cd server && API_URL=http://localhost:4000 npm test

# AI service fallback tests
cd ai && pip install -r requirements-dev.txt && pytest
```

---

## Deployment

`render.yaml` defines a Render Blueprint with:
- **`krikbuzz-api`** (`starter`, `numInstances: 2`, health check `/api/health`)
- **`krikbuzz-ai`** (`web`, Python/Uvicorn, health check `/health`)
- **`krikbuzz-redis`** (`keyvalue`, `starter`)

The `web/` directory can be deployed to Vercel with root directory `web` and `NEXT_PUBLIC_API` set to the `krikbuzz-api` URL.
