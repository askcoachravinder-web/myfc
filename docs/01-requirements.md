# MyFC — Systemic Constellations: Requirements (v1)

**Name:** MyFC (My Family Constellation) — locked. **Domain: myfc.work** (registered 30 Dec 2026 via Cloudflare Registrar, $10.20/yr flat. myfc.tech was abandoned: the .tech registry prices 4-letter 'myfc' as premium — $62.70 yr1 / $250.20/yr renewal. myfc.com is registered (2000, dormant), .online/.co.in/.app taken.)
**Decisions locked (29 Dec 2026):** (1) Facilitator-led, screen-share model for v1 (like Let's Constellate — only the facilitator moves pieces; clients join the video call, no account). (2) 2D top-down board + per-representative *perspective preview* ("what this token sees"). (3) **Representatives are abstract geometric tokens** (circles, squares, diamonds — including in the mockup), not human figures/silhouettes; a commissioned custom token set is a Phase-2 brand asset. (4) **India-first hosting** at launch (Mumbai region), global later.

## 1. Problem & opportunity

Facilitators run constellations online over Zoom/Meet but have no purpose-built spatial board: they improvise with Miro/PowerPoint figures, screen-share clumsily, lose the final image, and cannot save/compare a constellation across sessions.

**Benchmark — Let's Constellate (letsconstellate.online):** facilitator-only board, drag/rotate/resize reps, group/ungroup, colours/patterns, board text, shapes, arrows, emoji, images, undo/redo, notes, snapshots, export. Clients need no account (facilitator screen-shares). Timed plans gate *session length only*: Free 40 min, Flex $3.99 / 2 hrs, Pro $12.99/mo unlimited.

**Where v1 differentiates (without copying):**
1. **Perspective preview** — select any rep and see its eye-level view (who is in front, near/far, left/right). Let's Constellate has no first-person view; Constela has it in 3D at much higher complexity.
2. **Guided session arc** — built-in phase rail (Arrive → Clarify intention → Set up → Explore → Resolve → Integrate) with grounding/break timer, so a trainee facilitator is never lost.
3. **Snapshot timeline & compare** — named snapshots ("Beginning", "Mother turns", "Resolution") with side-by-side compare and an auto-generated client take-home summary (image + notes + movement log). Lets Constellate exports a diagram; it does not tell the story of the session.
4. **Templates** — ready boards: Family (3-generation genogram starter), Organisation (roles/stakeholders), Inner parts, Decision constellations, Timeline/zones overlays.

**Deliberately not in v1:** real-time co-editing by reps, built-in video, 3D board, client self-serve, marketplace/community. (Phase 2 — see roadmap in `02-tech-stack.md`.)

## 2. Users / personas

| Persona | Needs |
|---|---|
| **Facilitator** (primary, account holder) | Run a calm, precise session on Zoom/Meet; place reps fast; capture insight; send client a summary; re-open next session |
| **Client** (no account) | See the board clearly via screen-share; recognise themselves in the image; receive summary afterwards |
| **Representatives** (no account, v1) | Watch via screen-share; be moved *by* the facilitator; report sensations verbally |
| **Trainee facilitator** | Guidance, tutorial, templates, practice board with sample constellation |

## 3. Core session flow (happy path)

1. Sign up → verify email → land on **Dashboard** (past sessions, templates, plan/credits).
2. **New session** → pick template (blank / family / organisation / parts / decision) → board opens in *Preparation* (timer not running).
3. Place reps from the Rep Tray, name them (or keep blind), set facing/size/colour.
4. Press **Start session** → timer starts (plan-gated: Free 40 min, Flex debit, Pro unlimited) → phase rail shows "Set up".
5. Facilitate: drag/turn reps, add board text/shapes/zones, toggle **blind mode** (hide labels from view), take named **snapshots** at key moments.
6. **Perspective check:** click a rep → "See as this rep" → eye-level preview strip.
7. **End session** → auto summary page: final board image (PNG/PDF), snapshot timeline, notes, movement log, client intention. Download/share link; save to session history for "target vs actual" comparison next time.

## 4. Feature list (MoSCoW)

### Must have (v1 MVP)
- **Auth:** email + password, email verification, sign-in with an emailed 6-digit code, password reset. Google sign-in (fast follow).
- **Dashboard:** session list (search, client name, date), resume/duplicate/delete, plan + remaining minutes/credits widget.
- **Board canvas (the product):**
  - Infinite-feel board: pan + zoom (buttons, slider, pinch/wheel, fit-to-screen).
  - **Representatives (geometric tokens — decided):** drag from tray or click-to-add; drag to move; rotate (handle); resize (handle — stature/birth order); colour + pattern/decorate. Token shapes: **circle** (person), **square** (role/organisation element), **diamond** (object/archetype), **triangle** (event/force). Abstract shapes are culturally neutral, gender-free, blind-setup-friendly, and print cleanly; commissioned custom token artwork (still abstract, our own IP) comes in Phase 2. Duplicate (x1/x2/x3); bring to front/send to back; group/ungroup; delete; multi-select (lasso) move.
  - **Labels:** double-click to name; hide/show all labels (blind setup); label visibility per-rep.
  - **Board annotations:** text, arrows, shapes (circle/line/zone boundary), emoji, image upload, freehand hand/draw, board background colour/themes.
  - **Zones/overlays (optional tool, never pre-drawn — decided 29 Dec 2026):** boards start blank; facilitators may add timeline stripes, quadrants, or custom labelled zones (draw rectangle + name) when their method calls for it.
  - **Undo/redo** (history stack), autosave draft to cloud per move burst.
- **Session controls:** Preparation vs Live states; session timer with low-time warning ("10 min left", grace: session never hard-kills mid-work); pause timer during breaks.
- **Snapshots:** capture named snapshot (board state), thumbnail strip, click to restore view, side-by-side compare two snapshots, export single/compare image.
- **Notes panel:** facilitator private notes + client-facing intention/resolution text; per-rep observation notes (click rep → notes).
- **Perspective preview:** select rep → "View as" panel: simplified eye-level strip — figures in facing cone ordered near→far, left/centre/right; distance encoded by size/opacity; click figure in strip to highlight on board.
- **Session summary & export:** PNG + PDF export of final board (+ snapshots), movement log (who moved where/when — generated from history), printable client summary page, shareable read-only summary link (no account needed to view).
- **Templates:** 5 starter boards (above) + "save board as my template".
- **Tutorial:** interactive 5-min guided first board + short help/shortcut overlay inside the app.
- **Billing:** Free trial (2 × 40-min sessions, one-time) · **Wallet** (top-up minutes, pay for actual minutes used — see §8) · Pro $7/mo unlimited at launch. Payments: **Razorpay (UPI/cards, India) at launch**, Stripe added for global. Grace rule: running out never interrupts a live session; it blocks *starting* the next over-limit one.
- **Settings:** profile, board defaults (rep style, background), danger zone (cancel/delete account), data export (my sessions JSON).

### Should have (v1 if time, else v1.1)
- Keyboard shortcuts (E duplicate, [ ] rotate, Del, Ctrl+Z/Y, Space pan).
- Presenter mode: hide toolbar/panels for clean screen-share; large-pointer mode.
- Session audio-free "grounding" screen (breathing pacer + break timer overlay).
- Client name pseudonymisation quick-toggle ("Client A / Mother") for privacy in screenshots.
- Print-friendly board themes (high-contrast for handouts).

### Could have (Phase 2+)
- Real-time reps (each invited rep moves only their own figure, no account — Liveblocks/permissions).
- Built-in video/chat (drop Zoom dependency).
- 3D shared space; avatar figures with postures/emotions.
- Group workshop mode (multiple constellations, waiting room).
- Supervision/training mode (mentor observes, annotations).
- Multi-language UI (benchmark audience is international).

### Won't have (v1)
Native iOS/Android apps, recording/transcription of sessions, payments to facilitators (marketplace), AI interpretation of constellations (facilitator judgement stays central — see ethics §7).

## 5. Key screens (see `mockups/index.html` + `03-design-and-mockups.md`)

1. Landing + pricing (Free/Flex/Pro parity, "board tools same on every plan")
2. Sign up / sign in
3. Dashboard — sessions, templates, plan widget
4. **Board (hero screen)** — canvas, rep tray, toolbar, phase rail, timer, snapshots strip, notes drawer, perspective preview
5. Session summary / share page (client-facing, no account)
6. Tutorial overlay + templates picker

## 6. Non-functional requirements

- **Performance:** board interactive <2 s on mid laptop; drag at 60 fps with 100+ reps; autosave ≤1 s after last move.
- **Reliability:** autosave every board change (debounced) — a crash/refresh loses nothing; offline draft in localStorage as backstop.
- **Privacy/GDPR:** constellation data is sensitive (family/health-adjacent). EU hosting option, encryption at rest/in transit, export/delete-all self-serve, no analytics on board content, no session recording by the platform. Privacy policy + DPA-ready.
- **Accessibility:** WCAG 2.2 AA target; keyboard-operable board basics (nudge/rotate selected rep with arrows); visible focus; reduced-motion respect.
- **Devices:** desktop-first (facilitators screen-share from laptop); tablet usable; phone = view + summary only (board editing limited, clearly messaged).
- **SEO/marketing:** public landing/pricing/tutorial pages indexable; app behind auth.

## 7. Ethics & safety (constellation-specific, non-negotiable)

- Consent prompt on session start ("client has consented to online work & summary export") — facilitator attests; stored with session.
- **Blind mode default option** for sensitive setups; labels never baked into exported PNG unless facilitator chooses.
- Content warning / grounding assets in tutorial; "pause for grounding" one-click overlay from board.
- No AI interpretation, no diagnostic labels generated by the tool; movement log is factual only.
- Client summary link expires/revocable by facilitator.

## 8. Monetisation — take on Flex credits, and our adapted version

**Let's Constellate Flex, honestly assessed:** 1 credit = 2 hrs for $3.99; session keeps going if credits run out. It's a good model *for this market* — most facilitators run irregular, low-volume practices (a handful of sessions a month), so a $12.99 subscription they'd mostly waste is a hard sell; pay-as-you-go matches their income. The "never interrupts" grace rule is the smartest part: killing a timer mid-constellation during a client's emotional process would be unprofessional and destroy trust — Flex removes that fear.

Its weaknesses, which we improve on: (a) block-buying wastes money — a 50-minute session burns a whole 2-hour credit; (b) opaque balance ("how much do I have left?"); (c) revenue is lumpy. Our COGS per session is near zero (the board runs in the browser; the server only autosaves small JSON), so we can afford generosity benchmark can't easily copy without looking cheap.

**MyFC pricing (launch, India-first) — decided:**
- **Free trial:** 2 sessions × 40 min, one-time. Enough to feel the board, not enough to run a practice on.
- **Wallet (our Flex successor):** top up **$5 (≈ ₹399)** → balance in *minutes*, debited for **actual live minutes used** (rounded to 5 min), **never expires**. No wasted blocks, balance always visible, "never interrupts" grace rule kept verbatim. Position it as pay-per-session honesty, not a copy.
- **Pro: $7/mo** unlimited (≈ ₹499/mo India pricing via Razorpay if we localize). Undercuts Let's Constellate Pro ($12.99) by ~46% to win switchers, while staying well above our ~$30–60/mo total infra — roughly 10 Pro subscribers or ~12 wallet top-ups cover running costs. Raise toward $9–12 once we have traction/testimonials; grandfather early users.
- All board tools on every plan; plans gate *time only*. Later: team/training seats, annual Pro (~2 months free).

## 8a. Hosting & payments (India-first — decided)

Launch on **Cloudflare Workers (OpenNext) + Neon Singapore** (decided 29 Dec 2026): the Next.js app runs on Workers at the edge nearest each facilitator (Mumbai PoP for India), reaching **Neon Postgres in Singapore (`aws-ap-southeast-1`, ~35–45 ms from Mumbai)** via Hyperdrive pooling — chosen over RDS/Vercel for zero DB ops, $5/mo flat hosting, and automatic global edge at expansion. R2 (same account) holds exports and the OpenNext incremental cache. Note family/session data rests in Singapore (disclose in privacy policy; DPDP-permitted). Neon region is fixed at project creation, so Singapore must be picked day 1. Global expansion needs no re-architecture — Workers already run worldwide. Payments at launch: **Razorpay** (UPI is how India pays; ~2% vs Stripe's India friction) with GST invoice emails; add Stripe when we sell globally.

## 9. Success metrics (first 90 days)

Activation: ≥40% of signups start a first session · % sessions ended with ≥1 snapshot + exported summary · 4-week facilitator retention · Free→paid conversion ≥5% · NPS ≥50 from facilitators (short in-app survey after session 3).

## 10. Decisions log (29 Dec 2026) & remaining open questions

**Decided:** (1) Name **MyFC**, domain **myfc.work** (registered 30 Dec 2026, $10.20/yr; myfc.tech is a registry-premium name at $250.20/yr renewal — avoided). (2) Pricing: Free trial + Wallet $5 top-up (actual minutes, never expires) + **Pro $7/mo** launch — numbers in §8. (3) **No human figures** — abstract geometric tokens (circle/square/diamond/triangle) in v1; commissioned custom abstract token set in Phase 2. (4) **India hosting first** (Mumbai), global later; Razorpay at launch, Stripe for global.

**Still open:**
1. Genogram intake (family-tree form → pre-built board) in v1, or Phase 2?
2. Final geometric token → meaning mapping (circle=person etc. in §4) — confirm with 2–3 facilitators before locking tray UX.
3. Razorpay vs Stripe-only at launch if first users are outside India (applying for Stripe India is invite-based; Razorpay webhooks differ — affects Phase 0 effort).
