---
inclusion: fileMatch
fileMatchPattern: ["src/world/**", "src/ui/**", "src/app/app.css", "tests/e2e/**"]
---

# Visual direction

Art and UI rules for Case #01. Behavior stays in the approved specs; this file only says how a visual change must look and what it must not move. Live state (who writes which branch, CI, preview URLs) is in `.kiro/specs/rewind-and-debrief/run-state.md`.

## Baseline

- The visual baseline is PR #36, branch `agy/art-ui-overhaul`, head `16ac576` (read 2026-12-04, two commits on base `4ae718c`: `ade667c` foundation, `16ac576` wiring). It is a draft until it merges; until then `main` is not the baseline.
- PR #36 integrates after investigation-room 15.2, 15.4 and rewind-and-debrief 6.1 have merged. Its body holds the cherry-pick order and the merge notes for `Hud.tsx`, `LabelBar.tsx` and `Room.tsx`.
- New visual work builds on that baseline (its theme tokens in `src/ui/theme/`, its procedural textures in `src/world/art/`). Do not start a second theme.

## Ms. Lan's house at two times

One room, two states. The table in script section 5 is the source; the specs make it testable:

- 23:40 aftermath, ACT1 and ACT2 (Present state): investigation-room R7.2 and R7.4, design "Room blockout (numbers, DD-15)".
- 23:15 flashback, ACT3 (Flashback_State): rewind-and-debrief R4.1 to R4.9, design "`src/world/flashback`".
- Walls, door, window, Desk, cabinet, side shelf and wall board stay at the same positions in both states (RD R4.1). Dressing and light change; the room does not.
- The passbook is torn at 23:40 and intact in every 23:15 beat (RD R4.8). Do not add aftermath props to the flashback (RD R4.3).
- Build from blocks and procedural textures. An external asset needs a CC0 or open-source-compatible license recorded in `src/world/assets/CREDITS.md` (IR R7.5, tech.md "Assets").

## Evidence text

- Evidence text is always readable; effects never hide it (product.md, experience principles).
- Evidence_Text stays DOM text, at least 16 CSS px, contrast at least 4.5:1, with no effect layer above it: investigation-room R24.1 to R24.6, rewind-and-debrief R19.1 to R19.6. Layer order is fixed by IR D-11.
- VI and EN must both fit. Check both languages on every screen you restyle; no clipping, no overflow, no text drawn into the canvas (IR R25, RD R20).
- The readable-evidence journey `tests/e2e/readability.spec.ts` (investigation-room task 12.7) is the gate. Do not loosen it to make a style pass.

## Reduce effects

- Reduce effects tones down flashing and shaking. It never changes when a scare happens or what the player can do: script section 8, IR R23.5 and R23.10 to R23.14, RD R18.1 to R18.7.
- At most three flashes in any one second, with or without Reduce effects (IR R23.6, RD R18.7).

## Frozen during a visual pass

A visual change must not move any of these. If it has to, stop and report to the spec owner.

- Camera: the spawn pose, the pose kept across the Deduction_Board and the ACT3 Seat_View framings (IR R7.3, R7.6; RD R4.6).
- Collision: room bounds and the one Desk box (IR R8, DD-15, tech.md).
- Hit targets: Interaction_Point anchors, interaction range and the pose table (IR R10, design pose table under "Room blockout"). Decorative meshes must not catch the targeting ray (use `raycast={noRaycast}` as PR #36 does).
- Input handling: keys, Pointer Lock, focus order (IR R9, R11, D-7, D-8).
- Scare timing and triggers: once per Engine_Event, never random (IR R23.7, script section 8).

## Viewports

- Every visual change must pass at 1280x720 and 1920x1080 (IR R24.1, the two sizes of the 12.7 journey).
- Before handing off a visual change, run the commands in the Commands table of `structure.md`, including `npm run build` then `npm run test:e2e`.
