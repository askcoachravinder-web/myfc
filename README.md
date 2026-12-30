# MyFC — Systemic Constellations web app

A facilitator-led online constellation board (screen-share model like Let's Constellate,
with differentiators): Pac-Man geometric tokens whose mouth shows facing, floating colour
palette above the selected rep, per-rep perspective preview, guided phase rail, snapshot
story + client summary.

**Stack:** Next.js (App Router, TypeScript) on **Cloudflare Workers via OpenNext + Wrangler**.
Domain: **myfc.work** (registered 30 Dec 2026 via Cloudflare Registrar, $10.20/yr flat; myfc.tech was avoided — the registry prices it as a premium name, $62.70 yr1 / $250.20/yr renewal). Pricing: free trial + $5 Wallet (pay-per-minute) + Pro $7/mo.
Hosting/data plan: Workers edge + Neon Postgres Singapore (database phase).

## Run / deploy

```bash
npm install
npm run dev          # local Next dev server
npm run preview      # OpenNext build + local Workers preview
npm run deploy       # OpenNext build + deploy to Cloudflare, keeping recent versions' files
npm run deploy:built # deploy the build already in .open-next (use these, not `opennextjs-cloudflare deploy`)
```

## App structure

- `app/page.tsx` — landing + pricing
- `app/room/` — the constellation board (`components/BoardRoom.tsx`): floating Rep Box
  (drag-out reps, ×1/×2/×3), top rotate arrow + blue resize spot, square colour palette +
  mixer above the selected rep, double-click inline labels, right-click menu, snapshots,
  timer, blind mode, perspective preview, grounding overlay, idle fade (ring/palette/handles
  disappear after 6s idle). Navbar order mirrors Let's Constellate for switchers.
- `app/dashboard/` — rooms list (localStorage in MVP)
- `app/summary/` — client-facing session summary
- `app/login/` — placeholder sign-in (localStorage MVP; replace with Better Auth + Neon)

**MVP note:** persistence is browser localStorage per room. The production data layer is
underway: Drizzle schema (`lib/db/schema.ts`, per `docs/02-tech-stack.md` §3) + Better Auth
magic-link handler (`app/api/auth/`) are in place and build-verified; they activate once a
Neon (Singapore) `DATABASE_URL` is set (see `.dev.vars.example`) and migrations run — until
then `/api/auth/*` returns 503 and login falls back to the local MVP mode. Razorpay is next.

## Docs & mockup

- `docs/01-requirements.md` — PRD, MoSCoW features, ethics/safety, pricing decisions
- `docs/02-tech-stack.md` — stack, architecture, data model, roadmap, cost sketch
- `docs/03-design-and-mockups.md` — design tokens & screens
- `docs/04-letsconstellate-migration-ux.md` — switcher-UX mapping vs Let's Constellate
- `mockups/index.html` — original interactive prototype (design reference); screenshots in `mockups/screenshots/`
