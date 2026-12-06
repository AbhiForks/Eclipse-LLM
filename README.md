# Eclipse LLM

A chat app with a live news feed and research library. The browser is a lean React/Vite SPA;
all data work happens in a **Rust API gateway** built with axum + tokio.

```
Browser (React + TypeScript)
   │  /api/chat   /api/news   /api/arxiv   /api/conversations
   ▼
Rust gateway (axum) ── TTL cache ── JSON conversation store
   ├── Gemini 2.0 Flash (streaming SSE, key stays server-side)
   ├── Hacker News API (free, no key)
   ├── NewsAPI (optional key)
   └── arXiv Atom API (server-side, no CORS proxy)
```

No API keys are shipped in the client bundle. Without keys, the gateway serves clearly-labelled
offline fallbacks, so every screen works immediately.

## Quick start

Two terminals:

```bash
# 1. Rust gateway — http://127.0.0.1:3001
cp server/.env.example server/.env
cargo run --manifest-path server/Cargo.toml

# 2. Vite frontend — http://127.0.0.1:5173 (proxies /api to the gateway)
npm install
npm run dev
```

Open http://127.0.0.1:5173. No keys are needed for demo mode.

## Environment

| File | Variable | Purpose |
| --- | --- | --- |
| `server/.env` | `GEMINI_API_KEY` | Live streaming chat. Blank → offline demo responder. |
| `server/.env` | `NEWSAPI_KEY` | Headline categories. Blank → offline fallback (Hacker News stays live). |
| `server/.env` | `PORT` | Gateway port (default `3001`). |
| `.env` | `VITE_CLERK_PUBLISHABLE_KEY` | Optional Clerk auth. |
| `.env` | `VITE_DEMO_MODE=true` | Skip Clerk entirely. |

Placeholder values (`your_…`, `xxx`, `example`) are ignored by the gateway.

## Scripts

```bash
npm run dev          # Vite dev server (/api proxied to Rust)
npm run dev:api      # Rust gateway
npm run build        # typecheck + production bundle → dist/
npm run build:all    # build frontend + release gateway
npm run typecheck    # tsc --noEmit
npm run lint         # eslint
npm run test:run     # vitest
cargo test --manifest-path server/Cargo.toml
```

## API

| Endpoint | Description |
| --- | --- |
| `GET /api/health` | Liveness check. |
| `GET /api/config` | Which live features are enabled. |
| `POST /api/chat` | SSE chat stream (`message`, `history`). `data: {"delta":"…"}`, then `[DONE]`. |
| `GET /api/news?category=tech&page=1` | Cached news items + `hasMore`. |
| `GET /api/arxiv?query=cat:cs.AI` | Cached arXiv papers. |
| `GET/POST /api/conversations` | List / create conversations. |
| `GET/PATCH/DELETE /api/conversations/:id` | Read / save / delete a conversation. |

## Features

- **Chat** — real Gemini streaming with conversation context, stop control, code blocks, and
  server-side persistence (plus an honest offline responder).
- **Discover** — live Hacker News front page, NewsAPI categories with infinite scroll, and a
  Google News fallback for offline categories.
- **AI Compass** — daily digest with top story, story grid, and outbound sources.
- **Library** — saved chats with full-text search, plus a live arXiv browser.
- **Design** — AMOLED-native theme, Inter + Space Grotesk, CSS-only motion (respecting
  `prefers-reduced-motion`), responsive from phones to desktops.

## Deployment

`cargo build --release --manifest-path server/Cargo.toml` produces one binary that serves the
built `dist/` folder and the API together. Set keys in the host environment rather than in the
browser bundle.

## License

MIT — see [LICENSE](LICENSE).
