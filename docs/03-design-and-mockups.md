# MyFC — Design Direction & Mockups

**Live mockup:** open `mockups/index.html` in a browser (no build step). It is interactive: drag representatives, rotate with the handle/buttons, toggle blind mode, switch to a rep's perspective, change board skin, add a rep, take a snapshot, run the session timer, and jump between Landing / Board / Summary screens.

## Design principles (Operate mode — a tool facilitators stare at for 90 minutes)

1. **Calm, grounded, warm-neutral.** The board is the quiet room; chrome stays out of the way. No gradients-as-decoration, no gamified brightness.
2. **Spatial meaning is sacred:** distance, facing, size and grouping must read instantly at screen-share size (client watches a shared screen, often small).
3. **Facilitator control, client clarity:** presenter mode hides all editing chrome; labels can vanish (blind); summary is printable without the tool.
4. **One accent, used sparingly** (terracotta) for selection/active state; rep colours carry the emotional coding, not the UI.

## Current look (1 Jan 2027)

Every page follows the light homepage: **Sora** headings, **Inter** text, violet `#6D28D9` for selection and actions, a violet to teal
fill on main buttons, white cards on a pale lavender ground. Tokens live at the top of `app/globals.css`. The board opens on a light
dotted surface (stored as `linen`); sand, forest and slate are the other backgrounds. The section below is the original direction.

## Palette & type (tokens used in the mockup)

| Token | Value | Use |
|---|---|---|
| `--paper` | `#F7F3EC` | App background (warm paper) |
| `--board` | `#EFE7D8` (skins: linen / slate / forest) | Board surface |
| `--ink` | `#2B2620` | Text, figures (default) |
| `--accent` | `#B5502A` terracotta | Selected rep, primary actions, live timer |
| `--sage` | `#7D8C6F` | Secondary/success, zone fills |
| `--gold` | `#C9A227` | Objects/archetypes |
| `--line` | `#DDD3C0` | Borders, grid |

Type: **Fraunces** (display serif — warm, human, not clinical) for headings + **Inter** for UI/body. **Representatives are abstract geometric tokens** (decided 29 Dec 2026 — no human figures/silhouettes): circle = person, square = role/organisation, diamond = object/archetype, triangle = event/force, coloured/patterned per rep. Gender-free and culturally neutral by design; commissioned custom *abstract* token artwork is a Phase-2 brand asset. **Pac-Man style (added same day):** the circle is a Pac-Man head and the square has a matching notch — the mouth/notch *is* the facing indicator, so "turning a rep" reads instantly with no arrow or wedge overlay (people already know Pac-Man). Diamond/triangle point along facing. The mockup renders tokens as inline SVG in exactly this style.

## Screen inventory

### S1 — Landing + pricing (`mockups/index.html` → "Landing" tab)
Hero ("See the system. Move what matters."), live mini-board visual, how-it-works (3 steps over Zoom), pricing cards with benchmark parity (Free 40 min / Flex $3.99 per 2 hrs / Pro $12.99 unlimited — "board tools same on every plan"), facilitator testimonial slots, FAQ. CTA: "Start free — no card".

### S2 — Board (hero screen; the mockup's main tab)
- **Top bar:** session name + client label, phase rail (Arrive→Clarify→Set up→Explore→Resolve→Integrate), live timer + Start/End, Snapshot, Presenter, Export.
- **Left rail:** Rep Tray (adult/child/neutral/object, +Add, duplicates), board skins, zones/templates quick-add.
- **Canvas:** draggable reps (Pac-Man mouth = facing), rotate handle, size handle, name labels, board text, arrows. Zones are an *optional facilitator-added tool only* — boards start blank, no pre-drawn Then/Now-style zones (decided 29 Dec 2026). Multi-select drag = group move. Undo/redo, zoom (slider + fit), pan hint.
- **Right drawer (contextual):** selected rep — label + visibility (blind), colour/pattern, size/rotation sliders, per-rep notes; **Perspective preview** ("See as Mother") strip; session notes.
- **Bottom strip:** snapshot timeline (click to restore, compare), movement hint ("3 moves this phase").
- **Grounding overlay:** one-click breathing pacer + break timer (in mockup: button opens simple overlay state).

### S3 — Session summary (client-facing, no account)
Final board image large, intention → snapshot story (Beginning / turning point / resolution thumbnails), facilitator's closing words, movement log in plain language ("Mother moved closer to Daughter and turned to face her"), Download PDF / copy-client-link. Revocable link badge.

### S4 — Dashboard & templates (described; in roadmap Phase 0)
Session cards (client pseudonym, date, snapshot count, Resume/Export), plan widget (minutes/credits remaining, Upgrade), template gallery (Family 3-gen, Organisation, Inner parts, Decision, Timeline), settings incl. data export/delete-all.

## Interaction notes for the build

- Rotate: drag top handle *or* ←/→ with rep selected; facing wedge always shows gaze direction.
- Size = stature/birth order: drag corner handle; presets S/M/L in drawer.
- Blind mode: one toggle hides *all* labels on canvas + export (facilitator still sees them in tray list).
- Perspective preview algorithm: for selected rep, figures inside ±60° facing cone, sorted by distance; render eye-level strip with nearer = larger; off-cone figures shown dimmed at edges. Pure geometry over rep positions — implement in Phase 3, unit-tested.
- Presenter mode: collapses rails/drawer, enlarges board — designed for the Zoom share window.
