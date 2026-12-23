# Krikbuzz Live — Architecture

This document describes the actual architecture of the Krikbuzz Live repository as implemented in `web/`, `server/`, `ai/`, and `render.yaml`.

---

## High-Level System Diagram

```mermaid
flowchart LR
  subgraph Client["Web Client (web/ — Next.js 14 PWA)"]
    UI["App Router Pages<br/>/, /live, /recap, /auth<br/>+ AssistantChatbot + Voice"]
    CTX["AppContext.jsx<br/>State, REST, WS & Alerts"]
    SW["Service Worker (public/sw.js)<br/>Cache & Push Notifications"]
  end

  subgraph Backend["API & Realtime Tier (server/ — Express + ws)"]
    API1["krikbuzz-api #1<br/>HTTP + WS + Leader Simulator"]
    API2["krikbuzz-api #2<br/>HTTP + WS"]
  end

  subgraph Storage["Persistence & Coordination"]
    REDIS[("Redis (Optional / G1)<br/>Pub/Sub: kb<br/>Lock: kb:sim<br/>Rate Limit: rl:<uid>")]
    MONGO[("MongoDB (Mongoose)<br/>User, Ball, Pred, Chat, Sum")]
  end

  subgraph AIService["AI Service (ai/ — FastAPI)"]
    FAST["main.py<br/>/health /commentary /moderate<br/>/ask /summary /assistant"]
    GROQ["Groq Chat Completions<br/>(llama-3.1-8b-instant)<br/>+ Rule-Based Fallbacks"]
  end

  UI <--> CTX
  CTX <--> SW
  CTX -- "REST (JSON + Bearer JWT)" --> API1
  CTX <-- "WS /ws?matchId=demo&since=<seq>" --> API2
  API1 <--> REDIS
  API2 <--> REDIS
  API1 --> MONGO
  API2 --> MONGO
  API1 -- "HTTP (async / sync)" --> FAST
  FAST --> GROQ
```

---

## 1. Frontend Architecture (`web/`)

- **Framework:** Next.js `14.2.15` (App Router) with React `18.3.1`.
- **Styling:** Tailwind CSS `3.4.17` configured in `tailwind.config.js` with custom color tokens (`midnight-navy` `#080D18`, `electric-lime` `#B8F34A`, `muted-gold` `#D7B45A`, `stadium-green` `#42C96B`, `cricket-red` `#E63946`), typography variables (`Bebas Neue`, `Space Grotesk`, `Inter` via `next/font/google`), and `tabular-nums` for live telemetry.
- **State & Realtime Layer (`lib/AppContext.jsx`):**
  - Hydrates auth (`kb`), preview predictions (`kb_preds_v2`), notification opt-in (`kb_wicket_alerts`), and offline scorecard cache (`kb_offline_scorecard`) from `localStorage`.
  - Connects to `/api/matches/demo/score`, `/balls`, `/chat`, `/summaries`, and `/leaderboard` on mount.
  - Opens WebSocket `${WS_URL}/ws?matchId=demo&since=${lastSeqRef.current}` and reconnects after `1500ms` on drop when previously connected.
  - Falls back cleanly to `lib/sampleData.js` (or cached `kb_offline_scorecard`) when the backend is unreachable, surfacing explicit **Preview Mode** labels.
  - Persists latest live scorecard snapshot (`kb_offline_scorecard`) and registers `/sw.js`.
- **Routes:**
  - `/` — Editorial homepage with hero, live telemetry strip, turning points, stat strip, AI & leaderboard previews.
  - `/live` — Dual-layout Live Match Center (desktop/tablet scoreboard + prediction strip + commentary/Ask/chat columns; mobile stacked view with accessible tabs).
  - `/recap` — Post-innings summary with 3 highlights and dynamically ranked leaderboard (podium `#01–#03` + table `#04+`).
  - `/auth` — Sign Up / Sign In form with inline validation, password toggle, and `?mode=signin|signup` support.
- **PWA & Browser Integrations:**
  - `public/manifest.json` and `public/icons/icon.svg` define installable app metadata.
  - `public/sw.js` (`krikbuzz-live-v2`) uses **network-first** for HTML navigations (preventing stale CSS chunk hashes) and `/api/matches/*` responses, and **cache-first** for immutable `/_next/static/`, `/images/`, and `/icons/`.
  - `AskMatchPanel.jsx` integrates `SpeechRecognition` / `webkitSpeechRecognition` for voice queries and `speechSynthesis` for reading answers aloud.
  - `AppHeader.jsx` + `AppContext.jsx` manage browser `Notification` permission and fire wicket alerts via `ServiceWorkerRegistration.showNotification` (plus an in-app toast banner rendered by `AssistantChatbot.jsx`).

---

## 2. Backend Architecture (`server/`)

- **Entrypoint:** `server/index.js` runs Express HTTP and `ws` WebSocket server on a single `http.Server` (`PORT || 4000`, WebSocket path `/ws`).
- **Pure Domain Logic (`server/lib.js`):**
  - `B = ['0-5', '6-10', '11+']`
  - `bucketOf(runs)` maps over runs to its bracket.
  - `overStr(legalBalls)` formats overs from legal deliveries only (e.g., `87` → `'14.3'`).
  - `pointsFor(pred, runs)` awards `10` (exact), `3` (adjacent), or `0`.
- **Ball Simulator (`bowl()`):**
  - Runs every `BALL_MS` (default `2800ms`) on match `demo`.
  - Outcomes: ~3% wide (`wd`, +1 run, illegal), ~2% no ball (`nb`, 1 + `[0,1,4,6]`, illegal), ~4% wicket (0 runs, legal), remaining legal runs drawn from `[0,0,0,0,1,1,1,1,2,2,3,4,4,6]`.
  - Persists `Ball` document with incremented `seq` and denormalized scoreboard snapshot (`total`, `wkts`, `overs`), then calls `broadcast({ type: 'ball', ...doc })`.
  - Fires non-blocking `fetch(AI + '/commentary', ...)` after broadcast; when returned, updates `Ball.commentary` and broadcasts `{ type: 'commentary', seq, text }`.
  - When a legal 6th ball completes an over, calls `scoreOver(innings, over)` to score all unscored `Pred` records and broadcasts `{ type: 'over_scored', innings, over }`.
  - When `legal >= 120` or `wkts >= 10`, broadcasts `innings_end`, triggers `summarize()`, and resets state for the next innings.
- **WebSocket Reconnect & Replay:**
  - Clients connect with `/ws?matchId=<id>&since=<seq>`.
  - Socket starts with `ws.ready = false` and `ws.buf = []`.
  - Server streams missed `Ball` records from MongoDB (`seq > last`, sorted ascending, excluding `_id`/`__v`). Live broadcasts arriving during replay are queued in `ws.buf`.
  - After replay, `ws.buf` is sorted by `seq`, deduplicated against `last`, flushed, `ws.ready` is set to `true`, and `{ type: 'hello', seq: S.seq }` is sent.
  - Ping keepalive runs every `25000ms`.
- **Multi-Instance Scaling (`G1` — Redis):**
  - Enabled whenever `REDIS_URL` is set (`pub` and `sub` `ioredis` clients subscribed to channel `kb`, with `error` handlers).
  - `broadcast()` emits locally and publishes `{ id: instanceId, m, msg }` to Redis; peer instances call `sync()` to keep in-memory state `S` aligned and forward to their connected sockets.
  - `isLeader()` uses Redis atomic lock `SET kb:sim <ID> PX 6000 NX` + `PEXPIRE` so only one instance executes `bowl()`.
  - `limited(uid)` uses Redis `INCR rl:<uid>` with `EXPIRE 10` for shared cross-instance rate limiting (falls back to in-memory `Map` when Redis is disabled).

---

## 3. REST & WebSocket API Reference

### REST Endpoints (`server/index.js`)

| Method | Path | Auth | Request Body / Query | Response |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Public | — | `{ status: "ok", instanceId, redis }` |
| `POST` | `/api/auth/signup` | Public | `{ email, password, name }` | `201` `{ token, user: { id, email, name, role } }` (`409` duplicate, `400` invalid) |
| `POST` | `/api/auth/login` | Public | `{ email, password }` | `200` `{ token, user: { id, email, name, role } }` (`401` invalid) |
| `GET` | `/api/matches` | Public | — | `{ matches: [{ id: "demo", title, status, ...score }] }` |
| `GET` | `/api/matches/:id/score` | Public | — | `{ matchId, innings, runs, wickets, overs, runRate, seq, predictOver }` |
| `GET` | `/api/matches/:id/balls` | Public | `?since=<seq>` | `{ balls: [...] }` (ascending by `seq`, limit `5000`) |
| `GET` | `/api/matches/:id/predictions` | Bearer JWT | — | `{ predictions: [{ innings, over, bucket, points, scored }] }` |
| `POST` | `/api/matches/:id/predictions` | Bearer JWT | `{ innings, over, bucket }` | `201` `{ ok, innings, over, bucket }` (`400` bad bucket, `409` locked/duplicate) |
| `GET` | `/api/matches/:id/leaderboard` | Public | — | `{ leaderboard: [{ rank, userId, name, points, predictions }] }` (top 50) |
| `GET` | `/api/matches/:id/chat` | Public | — | `{ messages: [...] }` (latest 50, chronological) |
| `POST` | `/api/matches/:id/chat` | Bearer JWT | `{ text }` | `201` `{ ok: true }` (`429` >5 msgs/10s, `422` blocked by moderation) |
| `POST` | `/api/matches/:id/ask` | Bearer JWT | `{ question }` | `{ answer: "..." }` |
| `GET` | `/api/matches/:id/summaries` | Public | — | `{ summaries: [...] }` (latest 5) |
| `POST` | `/api/assistant` | Public | `{ message, history? }` | `{ reply: "...", source }` |
| `POST` | `/api/matches/:id/simulate` | Bearer JWT (`admin`) | — | `{ ok: true, ...score }` (`401`/`403` auth, `409` not leader) |

### WebSocket Messages (`/ws?matchId=demo&since=<seq>`)

- `{ type: "hello", seq }` — Sent after replay & buffer flush completes.
- `{ type: "ball", matchId, seq, innings, over, legal, batter, bowler, runs, extra, wicket, total, wkts, overs }` — Live or replayed delivery.
- `{ type: "commentary", seq, text }` — Asynchronous commentary patch for a prior delivery.
- `{ type: "over_scored", innings, over }` — Emitted after predictions for `over` are scored.
- `{ type: "chat", name, text, at }` — Moderated fan chat message.
- `{ type: "innings_end", innings, runs, wickets }` — Emitted when an innings concludes.
- `{ type: "innings_summary", matchId, innings, runs, wickets, fours, sixes, topBatter, topBowler, highlights }` — 3-highlight summary generated after innings end.

---

## 4. Database Schema (MongoDB / Mongoose)

| Model | Fields | Indexes |
| :--- | :--- | :--- |
| `User` | `email`, `name`, `pass` (bcrypt), `role` (`'fan'` default) | `email` (unique) |
| `Ball` | `matchId`, `seq`, `innings`, `over`, `legal`, `batter`, `bowler`, `runs`, `extra`, `wicket`, `total`, `wkts`, `overs`, `commentary` | `{ matchId: 1, seq: 1 }` (unique), `{ matchId: 1, innings: 1, over: 1 }` |
| `Pred` | `matchId`, `user` (ObjectId), `innings`, `over`, `bucket`, `points`, `scored` | `{ matchId: 1, user: 1, innings: 1, over: 1 }` (unique) |
| `Chat` | `matchId`, `user` (ObjectId), `name`, `text`, `at` | — |
| `Sum` | `matchId`, `innings`, `runs`, `wickets`, `fours`, `sixes`, `topBatter`, `topBowler`, `highlights: [String]`, `at` | — |

---

## 5. AI Service Integration (`ai/main.py`)

FastAPI service calling Groq's OpenAI-compatible endpoint (`https://api.groq.com/openai/v1/chat/completions`) with `temperature: 0.2`, `timeout: 6s`, model `LLM_MODEL` (default `llama-3.1-8b-instant`). If `GROQ_API_KEY` is unset or the request fails, every endpoint falls back deterministically so the app remains reliable and hallucination-free.

| Endpoint | Purpose | Grounding / Fallback Strategy |
| :--- | :--- | :--- |
| `GET /health` | Service health | Returns `{ "status": "ok" }`. |
| `POST /commentary` | 1-line commentary (≤25 words) | Passes only `{ overs, batter, bowler, runs, extra, wicket, total, wkts }`; rule-based fallback for wicket/wide/nb/6/4/0/runs. |
| `POST /moderate` | Abuse detection | Fast regex pre-filter (`BAD`) runs first; LLM returns `BLOCK` or `OK`. Node API also applies a regex check so moderation fails safe if AI service is down. |
| `POST /ask` | Grounded match Q&A | Node aggregates MongoDB `Ball` stats (`currentScore`, `batters`, `bowlers`); prompt enforces exact numbers or exact refusal `"I can't answer that from the match data I have."`; regex fallback handles top scorer, sixes, fours, wickets, and score/RR. |
| `POST /summary` | 3-highlight innings recap | Expects JSON array of exactly 3 strings; validates shape before returning, otherwise returns 3 template highlights from stored totals/top batter/top bowler. |
| `POST /assistant` | General chatbot helper | Friendly assistant for navigation, FAQs, rules, and live score from `context`; deterministic FAQ/greeting fallback when LLM is unavailable. |

---

## 6. Key Design Tradeoffs & Scaling Notes

1. **Async commentary:** Keeps live ball delivery fast (`<1s` fan-out) and immune to LLM latency or outages; commentary arrives as a subsequent `commentary` patch.
2. **Denormalized `Ball` snapshots:** Storing `total`, `wkts`, and `overs` on every ball makes `?since=<seq>` replay cheap with no per-ball aggregation.
3. **Redis pub/sub + MongoDB replay:** Pub/sub itself is fire-and-forget, so MongoDB + `?since=<seq>` remains the source of truth for durability and gapless reconnects.
4. **High-scale bottleneck awareness:** At 100k+ concurrent fans, per-ball REST refreshes (`refreshLiveMeta()` calling `/score` + `/leaderboard`), large in-process socket loops, and reconnect thundering herds would hit MongoDB and Node event loops first. Future hardening at that scale would embed scores directly in WS `ball` payloads, cache the leaderboard in Redis (updated only on `over_scored`), shard WS connections, and add jittered reconnect backoff.
