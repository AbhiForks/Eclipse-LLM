# Eclipse 2.0 — Onyx UI port

Eclipse 2.0 is a revamped Eclipse: the frontend UI is a faithful port of the
open-source [Onyx](https://github.com/onyx-dot-app/onyx) web app, with only the
branding changed to Eclipse and Eclipse's Rust-backed functionality kept
(chat streaming, news, arXiv, conversation persistence, optional Clerk auth).

Source reference (cloned locally, not vendored): `onyx-reference` at
`6828a2c` (`fix(tests): filter to seeded connector rows in
test_list_for_source_returns_visible_rows_newest_first (#20725)`).

## Licensing / attribution

Onyx is MIT-licensed outside its `ee/` (enterprise) directories. This port
uses only the MIT-licensed parts: `web/lib/opal` (the Opal design system),
`web/lib/shared/tokens` (design tokens), and non-`ee` app components under
`web/src`. No enterprise (`ee/`) code or assets are copied. The generated
token CSS in `src/opal-tokens.css` is derived from Onyx's token JSON files;
see its header. Eclipse retains its own MIT license (`LICENSE`).

## How Onyx is built (what was copied)

Onyx's web frontend is Next.js + React + Tailwind, but its look comes from
three layers, and those layers are what is ported here:

1. **Design tokens** (`web/lib/shared/tokens/*.json`, compiled by Style
   Dictionary into CSS variables): primitives (greys, warm-stone `tint-*`
   scale, brand reds), light semantics (`semantic-light.json`), dark semantics
   (`semantic-dark.json`), sizes/radius/shadows/motion, and typography presets
   (`typography-presets.json`). The generated CSS puts primitives + light
   semantics in `:root` and dark overrides in `.dark` — the exact format of
   Onyx's `css/opal` Style Dictionary formatter.
2. **Tailwind theme** (`web/lib/opal/tailwind-preset.cjs` +
   `web/tailwind-themes/tailwind.config.js`): every token above is exposed as a
   utility (`bg-background-tint-02`, `text-text-04`, `border-border-01`,
   `rounded-16`, `shadow-box-01`, `font-interface`, …), with Onyx's screen
   sizes (`sm 724px`, `md 912px`, `lg 1232px`, `2xl 1420px`), the chat column
   width (`--width-chat-message-max: 45rem`), and Hanken Grotesk as the
   interface/content font with DM Mono for code.
3. **Components/layouts** (`web/src/layouts/chromes`, `web/src/sections/sidebar`,
   `web/src/sections/chat`, `web/src/sections/input`, Opal `layouts/sidebar` and
   `layouts/root` CSS): a 3.25rem rail (`bg-background-tint-03`) beside a 15rem
   sidebar (`bg-background-tint-02`), sidebar tabs (hover `bg-background-tint-03`,
   selected `bg-background-tint-00`), a 45rem chat column, user bubbles
   (`bg-background-tint-02`, `rounded-ss/se/es-16`), plain full-width assistant
   responses, and the input bar (`shadow-box-01 bg-background-neutral-00
   rounded-16`, send/stop buttons on the bottom row).

## Stack adaptation (same look, Eclipse's stack)

| Onyx (source) | Eclipse 2.0 (target) |
| --- | --- |
| Next.js App Router, React 19 | Vite SPA, React 18, react-router (unchanged) |
| Tailwind CSS v4 (`@theme`-style preset) | Tailwind CSS v3 with the same token names, screens, radii, shadows |
| `@opal/*` components | Reimplemented on Eclipse's existing Radix/shadcn primitives, copying Opal class names, dimensions and state colors |
| next-themes (`defaultTheme="system"`) | Same behavior: system default, persisted light/dark toggle |
| next/font (Hanken Grotesk, DM Mono) | Self-hosted Fontsource woff2 files in `public/fonts/` (latin subset, like Onyx's `subsets: ["latin"]`) |
| SWR + Onyx backend APIs | Eclipse's existing hooks/context against the Rust gateway (unchanged contracts) |

Classes keep Onyx/Opal names, so the markup reads like the source it ports.

## Surface mapping

| Onyx surface | Eclipse 2.0 |
| --- | --- |
| `layouts/chromes/AppShell` + Opal `RootLayout` | `AppShell` (rail + sidebar + chrome header, `h-dvh`, no margin hacks) |
| `sections/sidebar/AppRail` (chat/scheduled/customize tabs, account footer) | Rail with Eclipse windows: Chat, Discover, Library, AI Compass; theme toggle + account/auth footer |
| `sections/sidebar/AppSidebar` (New Session, Search Chats, Recents) | Sidebar: brand header, fold button, **New Session** tab, **Search Chats** tab (⌘K menu), Recents section with the signed-in user's conversations |
| `sections/sidebar/ChatButton` | Conversation rows: hover actions (rename/delete), selected `bg-background-tint-00` |
| `sections/sidebar/ChatSearchCommandMenu` | ⌘K command menu over conversations (title + message search) |
| `sections/chat/ChatUI` + `lib/timeline/.../HumanMessage` | 45rem chat column, user bubbles, plain assistant responses, streaming, copy action |
| `sections/input/BaseInputBar` | Input bar: `rounded-16`, `shadow-box-01`, bottom-left model pill (live/demo from `/api/config`), stop/send buttons |
| `sections/Suggestions` | Suggestion rows under the empty-state input |
| Opal `Button`/`Surface` prominences | `src/components/ui/button.tsx` variants (primary `theme-primary-05`, secondary `bg-background-tint-01` + border, tertiary hover `bg-background-tint-03`) |
| Onyx auth pages / Opal auth layout (24rem container) | `AuthLayout`, Login, Clerk sign-in/up |
| App pages on `--app-container-*` widths | Discover, Library, AI Compass (Eclipse-only features, Onyx styling) |
| Marketing landing (Eclipse-only) | `Home` restyled with Onyx tokens and **Eclipse 2.0** revamp branding |

## Intentionally not ported

These need Onyx's backend (agents/projects/documents/admin) or Next.js
internals, so copying them would be dead UI. They are documented here rather
than faked:

- Sidebar windows for Scheduled tasks, Customize (agents), Settings and Admin,
  including rail peek/docking gestures and drag-and-drop chat projects.
- Rich content-editable prompt editor (mentions/files/tools) — Eclipse keeps a
  textarea with the same bar geometry, placeholder ("Describe your task…"),
  ⌘/Ctrl+Enter behavior and stop/send controls.
- Tool-call panels, sources panel, artifacts, voice — no Eclipse backend for them.

## Theme

Light is the `:root` (Onyx light semantics); `.dark` carries Onyx's dark
semantics. With no saved preference, Eclipse follows the OS,
exactly like Onyx's `defaultTheme="system"`. The rail footer toggle persists
an explicit light/dark choice in `localStorage` (`eclipse-theme`), applied
before paint by an inline script in `index.html` (no flash).

## Branding

Product name is **Eclipse** in the app chrome (sidebar wordmark, logo) and
**Eclipse 2.0** in marketing surfaces (landing hero, page title metadata,
README, package version) to mark the revamped release. No Onyx names, logos
or wordmarks are used.
