# MyFC UX Review — Designing for Let's Constellate Switchers

**Date:** 29 Dec 2026 · **Basis:** Let's Constellate's own tutorial (letsconstellate.online/tutorial.html, fetched today) mapped against `mockups/index.html`.
**Status:** P0 implemented in the mockup same day (navbar order, floating Rep Box with drag-out + ×1/×2/×3, top rotate arrow, blue resize spot, right-click menu, Ctrl+D/Z/B/S/E shortcuts; Tools panel lists their items with Board background + Delete wired, the rest stubbed for the full app). Verified in-browser — see `mockups/screenshots/board.png`.

## Premise

Early MyFC users will mostly be Let's Constellate facilitators. Every UI pattern they must *relearn* is switching friction; every pattern that feels identical carries their muscle memory over for free. Rule for v1: **same places, same gestures, same words — differentiate inside the familiar containers, not by rearranging the furniture.**

## 1. Their UI, as documented

- **Session navbar:** Home · Undo/Redo (Back/Forward Step) · Send-to-back / Bring-to-front · **Tools** (opens Tool Box) · Zoom · Move-the-board (pan) · Account/Settings
- **Rep Box (floating, on-board):** drag reps *out of the box* onto the board; duplicate-count button (1/2/3), reps replenish automatically; box minimises and drags to any board position
- **On-rep manipulation (direct, on the token):** resize by dragging the **blue spot**; turn by dragging/clicking the **round arrow on top**; focus = click rep (four blue dots); colour/decorate via toolbox after clicking rep; opacity in Tools
- **Group/Ungroup:** lasso-highlight, then **right-click menu**, or Tools buttons
- **Name:** double-click rep to write name (label up to 2 lines)
- **Tools panel:** Delete · Hand (draw shapes) · Group/Ungroup · Board background · Change colour · Decorate (patterns) · Text (click board to place) · Insert shapes (full/empty) · Emoji (resize/turn) · Image upload · Arrow · Pen · Brush · Colour
- **Notes + Snapshot:** titlable notes; snapshot saved to a chosen folder as PDF/JPG at any point
- **Session:** Enter session → **Start Session** starts the counted clock (Free 40 min); Prep before Start is free
- **Shortcuts:** Ctrl+D duplicate, Ctrl+Z undo, Ctrl+G group, Ctrl+Shift+U ungroup, Ctrl+B send-to-back, Ctrl+Y change colour, Ctrl+E Tools, Ctrl+S snapshot; ignored while typing in Notes/labels

## 2. Mapping: ours vs theirs

### Already familiar — keep exactly as-is
| Pattern | Theirs | Ours (mockup today) | Verdict |
|---|---|---|---|
| Start Session gate | Prep free, clock starts on Start | Same (timer idle until Start) | ✅ Keep identical words |
| Double-click to rename | Double-click rep | Inline editor on double-click | ✅ Keep |
| Click rep → colour toolbox near rep | Toolbox opens on click | Floating palette above rep | ✅ Keep — extend with patterns |
| Timer in top bar | Session timer | Top-bar timer | ✅ Keep |
| Snapshot strip | Notes & Snapshot sections | Bottom snapshot strip | ✅ Keep, add folder/PDF/JPG language |

### Friction — change to match their mental model (P0)
| # | Their pattern | Our current | Change |
|---|---|---|---|
| 1 | **Floating Rep Box on board**, drag-out reps, ×1/×2/×3 duplicates, minimise/move box | Fixed left rail, click-to-add | Replace rail tray with a floating Rep Box (same shapes/tokens); drag-out creates rep; duplicate-count control; box minimises + drags anywhere. Left rail space frees up for their Tools panel habits. |
| 2 | **Rotate: round arrow on top** of rep | Handle upper-right (moved for palette) + drawer slider | Move rotate handle back to top-centre of token. Palette already rests above with clearance (72px) — verify handle sits between token and palette without overlap. |
| 3 | **Resize: blue spot** dragged on token | Size slider in right drawer | Add blue-spot resize handle (bottom-right of token); slider stays as secondary in popover. Direct manipulation = their muscle memory. |
| 4 | **Top navbar ownership:** Home, Undo/Redo, Front/Back, Tools, Zoom, Pan, Account | Undo/Redo buried in left rail; zoom slider in rail; no Home/Front/Back buttons | Rebuild topbar in their order: Home · Undo · Redo · To-front · To-back · **Tools** · Zoom −/%/+ · Pan · Account. Move our extras (Snapshot, Grounding, Blind) into Tools/session menu or right end. |
| 5 | **Right-click menu** = Group/Ungroup + actions | No context menu; duplicate/delete in drawer | Add right-click menu on rep/selection: Group, Ungroup, Duplicate (Ctrl+D), Send to back (Ctrl+B), Bring to front, Delete, View as rep (our perspective). |
| 6 | **Tools panel** is *the* place for Text/Shapes/Emoji/Image/Arrow/Background/Hand/Pen/Brush | Scattered (rail skins, static examples only) | Single Tools button/panel mirroring their list and labels verbatim where sensible ("Hand", "Decorate", "Board background"). Text tool: click board to place, then draggable like reps. |

### Differentiate — keep ours, but house it inside familiar containers (P1)
| Our feature | Where it lives in v2 (familiar home) |
|---|---|
| Perspective preview ("See as rep") | Their tutorial already gestures at "viewing from rep perspective" — put ours as a **right-click / popover action "View as this rep"** + popover button, panel docks right. Don't let it redesign the board. |
| Floating colour palette | Already their click-rep-toolbox pattern — extend popover with **Decorate (patterns)** row + size slider + opacity, exactly where their toolbox puts them. |
| Phase rail (Arrive→Integrate) | Theirs has no phases — demote to a slim, collapsible strip under the navbar, never a required gate. Timer + Start Session stay the only loud elements. |
| Grounding break | Inside Tools/session menu ("Grounding break"), not a top-level button. |
| Blind mode | Tools menu toggle (eye icon) — facilitators look for view toggles there. |
| Pac-Man tokens | New shapes, same handles/gestures. First-run overlay maps it in one line: *"Mouth = facing. Turn/resize handles work like before."* |
| Wallet (vs Flex) | Same mental model (top-up, never interrupts) — label it "Wallet/Flex minutes" in onboarding copy for switchers. |

## 3. Mockup v2 layout spec (implement next, in this order)

1. **Top navbar** (their order): `⌂ Home | ↩ ↪ | ⤒ To front ⤓ To back | 🧰 Tools | − 100% + ⛶ | ✋ Pan | ⚙ Account` … right side: timer · Blind toggle · Snapshot · Start/End session.
2. **Floating Rep Box** (board top-left default): 4 token types (Pac circle, square, triangle, diamond), ×1/×2/×3 duplicates toggle, minimise (–), draggable by its header.
3. **On-token handles:** ⟳ round arrow top-centre (drag or click-to-step 15°), blue spot bottom-right (drag = resize), four-dot focus ring on selected (their focus cue).
4. **Click-rep popover** (above token, clear of it): square colour blocks + mixer · Decorate patterns · size slider · opacity · Duplicate/Delete.
5. **Right-click menu:** Group · Ungroup · Duplicate · Bring to front · Send to back · View as rep · Delete.
6. **Tools panel** (dropdown under Tools button): Hand, Text, Shapes, Emoji, Image, Arrow, Pen, Brush, Board background, Delete, Group, Ungroup — their words, their order.
7. **Phase rail** slimmed + collapsible under navbar; Grounding inside Tools.

## 4. Migration aids (cheap, high-value)

- **First-session overlay (2 min, skippable):** "You know Let's Constellate? Three things to spot: ① Rep Box floats on the board — drag reps out. ② Blue spot resizes, top arrow turns. ③ Mouth shows facing." — one screen per gesture, practice rep included.
- **Same shortcuts, same keys:** Ctrl+D/Z/G/B/Y/E/S exactly as their table (§1). Zero relearn.
- **Vocabulary parity in UI copy:** "Rep", "Tools/Tool Box", "Back/Forward Step" are their terms — use them in labels/tooltips even where our internals differ.
- **Later (Phase 1.1):** import a Let's Constellate snapshot image as board background (they export JPG/PDF) so a switcher's saved work isn't stranded.

## 5. What NOT to copy

- Timed hard stops / credit anxiety (our Wallet + never-interrupt grace stays — it's a reason to switch, surfaced in onboarding, not hidden).
- Human-figure reps (decided: geometric Pac-Man tokens).
- Their pricing ladder numbers (ours: Free trial / $5 Wallet / $7 Pro, §8 of requirements).
