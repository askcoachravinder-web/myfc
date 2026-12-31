# MyFC — Tech Stack & Build Plan

Stack principle: **one language (TypeScript) end to end, boring proven parts, board engine we don't have to reinvent.** v1 is facilitator-only (no real-time co-editing), which removes the hardest problem (CRDT sync) — but the data model is chosen so Phase 2 real-time drops in without a rewrite.

## 1. Stack (v1)

| Layer | Choice | Why |
|---|---|---|
| Language | **TypeScript** everywhere | One skillset, shared types board→API |
| Web app | **Next.js (App Router) + React 19** | SSR marketing pages for SEO + app routing in one repo; huge hiring/docs ecosystem |
| Styling/design system | **Tailwind CSS v4 + shadcn/ui-style components** (own tokens, see `03-design-and-mockups.md`) | Fast, consistent "Operate"-mode UI |
| Board canvas | **Fabric.js** (object model: reps/shapes/text/arrows as objects) **over HTML5 Canvas**, custom rep layer on top | Fabric gives drag/rotate/scale/group/serialise-to-JSON for free — the exact operations constellations need. (Alt considered: Konva — also fine; Fabric chosen for built-in JSON snapshotting.) |
| State | **Zustand** (board/UI state) + TanStack Query (server data) | Simple, undo history is just a Zustand snapshot stack |
| API | **Next.js Route Handlers / Server Actions** (same repo, modular monolith) | No separate backend to deploy v1 |
| Database | **Neon Postgres (Singapore, `aws-ap-southeast-1`) via Drizzle ORM** — decided 29 Dec 2026 | Serverless Postgres, branchable/scalable, no DB ops; relational sessions/users/billing, board state as JSONB. Neon has no Mumbai region — Singapore is ~35–45 ms from Mumbai, fine for debounced autosave (never per-drag-frame). ⚠️ A Neon project's region is **fixed at creation** — create it in Singapore on day 1. |
| Auth | **Better Auth** (self-hosted, emailed 6-digit code+Google) on Postgres sessions | No per-seat auth vendor lock-in; an emailed code suits facilitators |
| Payments | **Razorpay at launch** (UPI/cards, GST invoices) → Stripe for global | Wallet minutes as metered balance in our DB (`credit_ledger`), granted by webhook; India-first means UPI on day 1 |
| Storage | **S3-compatible** (Cloudflare R2) — board PNG/PDF exports, uploaded images | Cheap egress; signed URLs for client summary links |
| Export | Board JSON → PNG via Fabric `toDataURL`; PDF via `@react-pdf`/print CSS from summary page | Summary page is the PDF source of truth |
| Email | **Resend** (transactional: sign-in code, summary-sent) | Simple API, good deliverability |
| Hosting | **Cloudflare Workers via OpenNext (decided 29 Dec 2026)** — Next.js deployed to Workers (`@opennextjs/cloudflare` adapter, `nodejs_compat`); **Hyperdrive → Neon Postgres Singapore** (`pg` driver, Neon pooling off — Hyperdrive pools); R2 incremental cache + exports; Cloudflare DNS/CDN | $5/mo Workers Paid flat (10M requests incl.) beats Vercel Pro $20; Workers execute near users (Mumbai PoP for India) and global expansion is automatic edge, no new regions to provision. DB hop Mumbai-edge→Singapore ~35–45 ms, only on autosave/API calls (board is client-side). Own the adapter config (`wrangler.jsonc`, `open-next.config.ts`); mind Workers limits (128 MB isolate, 30s CPU default/5 min max — fine for our thin API; keep PDF/PNG client-side). Data rests in Singapore — disclose in privacy policy (DPDP-permitted); India-only residency later = new Neon project + dump/restore migration. |
| Domain | **myfc.work** (registered 30 Dec 2026 via Cloudflare Registrar, $10.20/yr flat) | myfc.tech avoided (registry-premium: $62.70 yr1 / $250.20/yr); .com registered 2000 (dormant), .online/.co.in/.app taken |
| Analytics/observability | Privacy-respecting analytics (Plausible/Umami) + Sentry (errors, board content scrubbed) | GDPR posture: never send board JSON/content to analytics |
| Testing | **Vitest** (unit: board ops, perspective calc, billing) + **Playwright** (signup→board→export E2E) | Board interactions are the risk — test them |
| Realtime (Phase 2) | **Liveblocks** (presence + storage sync) | Drop-in co-editing later without CRDT homebrew |

## 2. Architecture (v1)

```
Browser (Next.js/React)
├─ Marketing pages (SSR, SEO) ── Landing / Pricing / Tutorial
├─ App (auth-gated)
│   ├─ Dashboard (sessions, templates, plan)
│   └─ Board editor ── Fabric.js canvas + Zustand store
│        ├─ autosave (debounced) ──► API ──► Postgres (board_state JSONB, version++)
│        ├─ localStorage draft (offline backstop)
│        └─ export ──► PNG (canvas) / PDF+summary (server render) ──► R2
└─ Client summary link ── read-only page (signed token, revocable)

Services: Neon Postgres (Singapore) · Razorpay webhooks (Stripe when global) · Resend · R2 · Sentry
```

Key design decisions:
- **Board state = Fabric JSON + our metadata** in one JSONB column per version. Snapshots = rows copying that JSON + name + timestamp. Undo = client-side stack; persistence = last-saved version. This makes templates, duplicate-session, compare, and Phase-2 sync all the same operation: load JSON.
- **Reps are typed objects:** `{ id, kind: 'person'|'object'|'archetype', label, labelVisible, x, y, rotation, scale, colour, pattern, notes }` mapped to Fabric objects. Perspective preview is pure geometry over this list (facing cone + distance) — no canvas magic.
- **Timer/plan enforcement is server-side:** session start records `started_at`; client timer is display-only. Wallet debit on session end (actual live minutes, rounded to 5 min) via webhook-safe DB transaction against `credit_ledger`; over-limit never kills a live session (set flag, block next start).
- **Movement log:** every committed board change appends `{ts, repId, from, to, rotation}` server-side (throttled) → powers summary story + Phase-2 replay.

## 3. Data model (core tables)

```
users(id, email, name, stripe_customer_id, plan, flex_minutes_balance, created_at)
sessions(id, user_id, client_label, intention, status[prep|live|ended],
         board_state JSONB, board_version, started_at, ended_at, template_id,
         consent_attested_at, summary_token, summary_revoked_at)
snapshots(id, session_id, name, board_state JSONB, created_at)
notes(id, session_id, scope[session|rep], rep_id?, body, visibility[private|client])
movements(id, session_id, rep_id, payload JSONB, created_at)
templates(id, user_id|null=system, name, board_state JSONB)
exports(id, session_id, kind[png|pdf], storage_key, created_at)
credit_ledger(id, user_id, delta_minutes, reason, ref, created_at)  -- auditable Flex balance
```

## 4. Build roadmap (solo/small team, realistic)

| Phase | Scope | Weeks |
|---|---|---|
| **0. Foundations** | Repo, design tokens, auth, dashboard shell, landing/pricing pages | 1–2 |
| **1. Board MVP** | Fabric canvas: reps (add/drag/rotate/resize/label/colour/group), pan/zoom, undo/redo, autosave, templates | 3–5 |
| **2. Session tools** | Timer + plans (Free trial / Wallet $5 / Pro $7 via Razorpay), notes, snapshots + compare, zones/text/shapes/arrows/images, geometric token tray (circle/square/diamond/triangle) | 6–8 |
| **3. Differentiators** | Perspective preview, phase rail + grounding overlay, summary/export/share link, tutorial overlay | 9–10 |
| **4. Polish & launch** | E2E tests, accessibility pass, privacy/GDPR docs, soft launch to 10 facilitators, iterate | 11–12 |

**Phase 2 (post-launch):** real-time reps (Liveblocks), built-in video, 3D view, multi-language, genogram intake → auto-board.

## 5. Risks & mitigations

| Risk | Mitigation |
|---|---|
| Fabric ergonomics (tablet/touch, rotation handles) clash with constellation gestures | Custom rep handles layer; Playwright + manual device testing in Phase 1, budget 2 wks |
| Sensitive family data breach | EU region DB, encryption, signed revocable summary links, scrub board content from logs/analytics, pen-test before marketing push |
| Facilitators habituated to Let's Constellate/Miro | Migration import (load Fabric-compatible JSON/image), parity pricing, 5-min tutorial, templates that mirror their method |
| Scope creep to 3D/realtime | v1 scope locked to §4 of requirements; Phase 2 gated on retention metrics |

## 6. Cost sketch (checked against vendor pricing, 29 Dec 2026)

"Sketch" = order-of-magnitude budget, not a quote. The point: **while user counts are small, most of this stack is free**, because usage is tiny (board renders in the browser; the server stores small JSON states and serves pages). Costs only appear when a specific free allowance is crossed.

| Item | Free allowance | Paid rate after that | Realistic early cost |
|---|---|---|---|
| **Neon Postgres (Singapore)** | Free: 100 CU-hours/mo, 1 GB storage, scales to zero when idle | Launch: **usage-based, no minimum** — $0.106/CU-hour compute, $0.35/GB-mo storage | ~$0 on Free; ~$6.50/mo typical Launch use (50 CU-h + 2 GB); ~$23/mo only if compute runs 24×7 |
| **App hosting: Cloudflare Workers (decided)** | Workers Free: 100k req/day, 10 ms CPU/invocation — too tight for the app API | Workers Paid **$5/mo minimum**: 10M requests + 30M CPU-ms included, then $0.30/M requests, $0.02/M CPU-ms; egress free | **$5/mo flat** at our scale (vs Vercel Pro $20/mo) |
| **Cloudflare R2** (exports/images) | 10 GB storage, 1M writes, 10M reads/mo, **egress free** | $0.0185/GB-mo beyond | $0 for a long time (1,000 PNG exports ≈ 1 GB) |
| **Resend** (email) | 3,000 emails/mo (100/day cap) | Pro $20/mo for 50,000 | $0 until ~1,500 sessions/mo |
| **Sentry** (errors) | Free Developer: 1 user, 5,000 errors/mo | Team $26/mo | $0 solo; $26 when a 2nd dev joins |
| **Domain myfc.work** | — | $10.20/yr flat at Cloudflare Registrar (no premium tier) | Yearly, not monthly |
| **Razorpay** (payments, not hosting) | — | ~2% per transaction | $0.14 per $7 Pro sale (vs Stripe $0.50) |

**Scenarios:**
- **Building/first users:** ~$0–5/mo (free tiers) + domain yearly.
- **Early paying (Cloudflare path):** Workers $5 + ~$6.50 Neon + $0s ≈ **$12/mo** (vs ~$27/mo on Vercel Pro, ~$10/mo on AWS App Runner — Cloudflare chosen for edge/global story + flat pricing, not cheapest-possible).
- **Growing (<500 paying, always-on-ish):** Neon ~$23 + Workers ~$5–15 (request overage is $0.30/M — negligible) + maybe Resend $20 / Sentry $26 ≈ **$50–75/mo**, reached only when free tiers are genuinely exhausted.

**Break-even:** a $7 Pro nets ~$6.86 after Razorpay (2%) → **2 subscribers cover the ~$12/mo early bill; ~9 cover $60/mo.** (Wallet note: the $5 top-up's minutes-per-rupee rate still needs setting — proposal: $5 = 120 minutes, same value as benchmark Flex but charged per actual minute.) Stack scales to ~10k users before re-architecture; the first real cost jumps are Neon always-on compute and a 2nd Sentry seat, both predictable.
