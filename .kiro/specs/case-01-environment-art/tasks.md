# Implementation Plan: case-01-environment-art

## Overview

This plan delivers the art pass of `requirements.md` in one capture round: a same-angle baseline, the 23:40 room and its light, the laptop screens, the photos, the wiring of each piece in its file owner's turn, and a QA pass over images, interaction and performance. It follows `design.md`. P0 (tasks 1.1, 1.2, 2, 3, 5 and the P0 part of 7) ships a capture round even if P1 (tasks 4.1, 4.2, 6 and the P1 part of 7) is deferred.

### Baseline (already on `main`, not tasks)

The Art_Baseline is `main` at `d51dc7e1bf76157d6ded88b7bba23e159553588e`, the merge of PR #46, which superseded PR #36 (`16ac576`, closed unmerged) and added the 720p polish. It already contains, as verified in code (design "Baseline and what already exists"):

- `src/world/art/proceduralTextures.ts` and its test: the DataTexture floor, wall, wood, door, decal, contact-shadow, cup-ring, torn-paper and portrait textures.
- `src/world/art/RoomArchitectureArt.tsx`: floor, walls, wainscot, door, Desk veneer, shelf and cabinet skins, wastebasket, photo frames, three-layer window, contact shadows and decals.
- `src/world/art/PresentArtProps.tsx` and `FlashbackArtProps.tsx`: the 23:40 and 23:15 props.
- The HUD, menu and Object_Screen theme in `src/ui/theme/` and the components PR #46 restyled.
- `Room.tsx` skipping the six occluded shell slabs, and the Playwright expect timeout for cold software WebGL.

None of this is redone here. Tasks below change only the gap. `main` at `5e433bb` (PR #47) has the same `src` tree as the Art_Baseline; it added only `tests/e2e` journeys and the `beforeReconstruct` option of `playToAct3Handoff`, which the ACT3 captures can use to freeze `page.clock`.

### Conventions for every task

- **Base.** No task starts before the docs PR that adds this spec has merged on `main`. A task's base is a `main` commit that contains that PR and every task in its **Depends on**. The only exceptions are the two branches in Notes "Branches made before this spec merged", which are rebased before merge.
- **Branch and worktree** (AGENTS.md): `git worktree add -b task/case-01-environment-art-<id> ../kiroween-case-01-environment-art-<id> <BASE>`, then `npm ci`. The same Notes paragraph lists the only branches with other names. One writer per branch. Edit only the paths in **Owns**; if another file must change, stop and send a blocking example to the spec owner.
- **Depends on.** A bare ID is a task of this spec (`2` means `case-01-environment-art/2`). Tasks of other specs are written in full (`rewind-and-debrief/11.3`).
- **Join points.** Files of other specs are changed only as design "Ownership and turns" sets out (J-1 to J-11). A task that owns a join-point file (6 for J-7 and J-8, 5 for J-8) writes it only after the turn condition in its row holds, and quotes that condition in its handoff note.
- **Files that stay with other specs.** No task edits `src/engine/**`, `src/cases/**`, `src/locales/**`, `src/interaction/**`, `src/presentation/**`, `src/app/**`, `src/world/room/**`, `src/world/flashback/**`, `src/world/scares/**`, `src/ui/magnifier/**`, `src/ui/hud/**`, `src/ui/screens/**`, `src/ui/pause/**`, `src/ui/theme/**`, `tests/e2e/helpers/**`, `package.json` or any file under `.kiro/` other than `.kiro/specs/case-01-environment-art/capture-log.md`.
- **Green** means `npm run typecheck`, `npm run test`, `npm run lint` and `npm run build` all exit 0. A journey is run as `npm run build`, then the listed `npm run test:e2e -- <file>` command.
- **Captures.** `ART_CAPTURE=1 npm run test:e2e -- tests/e2e/environment-art/capture.spec.ts --project=chromium-headless --headed` writes PNGs to `${ART_OUT_DIR}/<sha>/<shot>-<width>x<height>.png`. `ART_PERF=1 npm run test:e2e -- tests/e2e/environment-art/perf.spec.ts --project=chromium-headless --headed` writes the probe numbers next to them. `ART_OUT_DIR` defaults to `../kiroween-art-captures`, a sibling of the worktree, outside git and outside the Playwright `outputDir` (Playwright empties `test-results/` at the start of every run). Both specs create the folder and never delete it. Both run on the Capture_Machine; CI skips them. PNGs are attached to the task PR.
- **Capture log rows.** Only 1.1 and 7 write `capture-log.md`. Every other task records its rows (before and after numbers, crop values, drops with their numbers, owner decisions, HUD or menu bugs) in a `Capture log` section of its PR description, in the column layout of `capture-log.md`, with PNG names and SHA-256. Task 7 copies every merged task's section into `capture-log.md` (design "Capture log").
- **Handoff note** (AGENTS.md), carried by the last commit of the task branch:

  ```text
  Task: case-01-environment-art/<id>   Base: <sha>   Head: <sha>
  Files: <changed files, all inside Owns>
  Commands: <command> → <actual result>
  Try it: <steps to play it yourself>
  Open: <one remaining risk or question>
  ```

  Commit messages use `case-01-environment-art/<id>: <behavior>`. Push `task/case-01-environment-art-<id>`; do not merge into `main`. The integrator merges, runs the shared checks and updates the checkboxes in this file. A task stopped midway commits its partial work with `Last green: <sha>`, `Failing: <test or step>`, `Next: <action>`.
- **No fixed waits.** Journeys wait on visible state (an element, `data-camera` becoming still, a found mark) and never on `waitForTimeout`.

## Tasks

- [ ] 1. Capture the baseline

  - Parallel: 1.1 and 1.2 own disjoint files and need nothing from this spec, so they run in wave 0 beside 3, 4.1 and 4.2.

  - [ ] 1.1 Build the same-angle capture journey and the performance probe, and record the baseline
    - ID: case-01-environment-art/1.1
    - Covers: R9.2, R11.1, R11.2, R11.3, R11.5; design "Shot list", "Measurement"
    - Depends on: none (base contains the Art_Baseline)
    - Owns: `tests/e2e/environment-art/shots.ts`, `tests/e2e/environment-art/capture.spec.ts`, `tests/e2e/environment-art/perfProbe.ts`, `tests/e2e/environment-art/perf.spec.ts`, `.kiro/specs/case-01-environment-art/capture-log.md`
    - Work:
      - `shots.ts`: the Shot list S-01 to S-19 of the design as data (pose or screen, state, Reduce effects, the requirement IDs it checks), plus, at both sizes, the crop boxes for R2.2 (S-07 cabinet front and adjacent wall) and for R3.1 (S-01 `passbookPool` and `laptopScreen`). S-14 and S-15 put the lens on the `hitAreas.ts` rectangle centres and on (20, 20), read from `EXPERT_AREAS` and `OFFICER_AREAS`, so the positions are the same before and after any redraw.
      - `capture.spec.ts`, skipped unless `ART_CAPTURE=1`: reach each Shot with keys and mouse through `playToRoom`, `walkTo`, `openObject` and `playToAct3Handoff` from `tests/e2e/helpers/journey.ts` (read-only, J-9), wait for `data-camera` to be still, and save a page screenshot at 1280 × 720 and 1920 × 1080. ACT3 Shots advance Beats with the Beat_Panel controls and `page.clock`. A Shot that cannot be reached on the base is saved as a text note "not reachable: <reason>", not skipped silently.
      - `perfProbe.ts` and `perf.spec.ts`, skipped unless `ART_PERF=1`: the init-script probe and the sampling of design "Measurement" at S-01, S-02, S-06, S-07, S-08 and S-09.
      - `capture-log.md`: the Capture_Machine fields, the base SHA, one row per Shot and viewport (PNG name, SHA-256, probe numbers, crop contrast for S-07, the p95 relative luminance of the two S-01 crops), the `dist/assets` sizes from `npm run build`, the 23:15 window result for requirements OQ-4, and any HUD or menu bug seen (R9.2) with its steps.
    - Exit check: `ART_CAPTURE=1` and `ART_PERF=1` runs above → pass on the Capture_Machine, with a PNG or a "not reachable" note for every Shot at both sizes; `npm run test:e2e -- tests/e2e/environment-art` without the variables → the two specs report skipped; `git grep -n waitForTimeout -- tests/e2e/environment-art` → no output; Green.
    - Handoff evidence: commit `case-01-environment-art/1.1: same-angle capture journey and baseline`. The PR attaches the PNGs. Note fields as in Conventions; Try it: the two commands above; Open: which Shots were not reachable and why.
    - _Requirements: 9.2, 11.1, 11.2, 11.3, 11.5_

  - [ ] 1.2 Write the magnifier hit journey on the Art_Baseline photos
    - ID: case-01-environment-art/1.2
    - Covers: R6.4; design "Testing strategy" (`magnifier-hits.spec.ts`); IR-R17.6, IR-R17.7, IR-R19.9, IR-R28.2
    - Depends on: none
    - Owns: `tests/e2e/environment-art/magnifier-hits.spec.ts`
    - Work: in the default suite, at 1280 × 720 and 1920 × 1080: open laptop tab 2, turn the Image_Magnifier on by its button, click the centre of `SIX_FINGER` and of `CERT_TEXT` (from `EXPERT_AREAS` in `src/ui/magnifier/hitAreas.ts`, scaled by the photo element's box) and see each shown as found; click (20, 20) and see no new mark and an unchanged clue counter. Reach thread 2 with marking enabled through the TRAP_01 steps that `trap-one-click.spec.ts` (`investigation-room/12.6`) uses, and do the same for `INSIGNIA`, `NAMEPLATE`, `ACCOUNT` and (20, 20). Mouse and keyboard only. Today `playToAct3Handoff` clicks only `CERT_TEXT`, `SIX_FINGER` and `INSIGNIA`, at 1280 × 720; this journey adds the other two Signs, the 1920 × 1080 size and the outside clicks.
    - Exit check: `npm run build` → exit 0; `npm run test:e2e -- tests/e2e/environment-art/magnifier-hits.spec.ts` → pass; Green.
    - Handoff evidence: commit `case-01-environment-art/1.2: magnifier hit journey at two viewports`. Note fields as in Conventions; Try it: the command above with `--headed`; Open: none expected.
    - _Requirements: 6.4_

- [ ] 2. Build the 23:40 room light, contact and window glass (P0)
  - ID: case-01-environment-art/2
  - Covers: R1.1, R1.3, R1.4, R1.5, R1.6, R2.1, R2.2, R2.3, R3.1, R3.2, R3.3, R3.4, R3.5, R4.4, R8.4, R8.5, R10.1, R11.4; design A-1, A-2, A-3, A-4, A-7, "Layering of the window", DD-1
  - Depends on: 1.1, 3 (it imports `screenFollowFactor` from `laptopScreens.ts`, read-only)
  - Owns: `src/world/art/lightPools.ts`, `src/world/art/lightPools.test.ts`, `src/world/art/RoomArchitectureArt.tsx`, `src/world/art/PresentArtProps.tsx`
  - Parallel: runs beside 6 (disjoint Owns). Task 5 writes `PresentArtProps.tsx` after this task has merged.
  - Work:
    - `lightPools.ts`: the four textures of design "Files and interfaces", deterministic, built with `createPrng`.
    - `PresentArtProps.tsx`: the cold shade decal on the Desk top around the torn passbook (A-1), the brighter paper core by colour, the contact cores under the toppled chair (A-3), and the longer lit phone edge and shelf spot (A-7), whose `meshBasicMaterial` opacity follows `screenFollowFactor` of the `phone-glow` block (base 1.55), found by `scene.getObjectByName` as design `LaptopScreenFace` describes.
    - `RoomArchitectureArt.tsx`: the floor shade decal (A-2), the Family_Corner edge colours (A-2), the contact cores under the Desk legs and the wastebasket (A-3), and the glass layer at `minZ + 0.034` with `renderOrder={2}`, as in design A-4 and "Layering of the window".
    - Every new mesh has `raycast={noRaycast}`; no light is added; nothing glows; nothing moves or changes over time on its own (R1.6). No mesh this task adds that rises more than 0.005 m above the floor lies in the strip 0.3 m either side of x = −1.1 between z = 2.5 and `DESK.box.maxZ`; flat floor decals (y ≤ 0.005) are allowed; the Art_Baseline toppled chair (`CHAIR`, `chair-seat`, `chair-back` and its art frame), its scuff and its contact shadow stay where they are (R3.2).
  - Exit check: `npx vitest --run src/world/art/lightPools.test.ts src/world/art/proceduralTextures.test.ts` → pass; `npm run build`, then `npm run test:e2e` → pass, the spawn-walk and readability journeys included; `git diff --stat <base>` lists only Owns; the capture and probe runs of 1.1 on the head → after PNGs for S-01 to S-07 and probe numbers within the design thresholds, or a drop entry per item over a threshold (R11.4), and the S-01 crop luminance values, all in the PR's `Capture log` section; Green.
  - Handoff evidence: commit `case-01-environment-art/2: 23:40 light pools, contact and window glass`. The PR shows the S-01 to S-07 Same_Angle_Pairs side by side at both sizes and has a `Capture log` section with the probe table. Note fields as in Conventions; Try it: `npm run build && npm run preview`, click Start, enter the room and walk to the Desk; Open: any item dropped.
  - Review: required. A Reviewer checks R3.1 (passbook first from the door) and R2.4 on the pairs.
  - _Requirements: 1.1, 1.3, 1.4, 1.5, 1.6, 2.1, 2.2, 2.3, 3.1, 3.2, 3.3, 3.4, 3.5, 4.4, 8.4, 8.5, 10.1, 11.4_

- [ ] 3. Build the per-state laptop Screen_Graphics (P0)
  - ID: case-01-environment-art/3
  - Covers: R5.1, R5.2, R5.3, R5.7, R10.1; design A-5, A-6, "Files and interfaces" (`laptopScreens.ts`, `LaptopScreenFace.tsx`), DD-2, DD-3
  - Depends on: none
  - Owns: `src/world/art/laptopScreens.ts`, `src/world/art/laptopScreens.test.ts`, `src/world/art/LaptopScreenFace.tsx`
  - Parallel: wave 0 beside 1.1, 1.2, 4.1 and 4.2. Mounts nothing; task 5 mounts `LaptopScreenFace`, and task 2 imports `screenFollowFactor`.
  - Work:
    - `laptopScreens.ts`: `laptopScreenTexture(kind, aspect)` for `redText`, `greenProfit` and `redFrozen`, 160 texels high and `Math.round(160 × aspect)` wide, cached per kind and aspect, glyph-free: the frozen layout (red field, white padlock, a balance bar struck through, a warning triangle) shared by `redText` and `redFrozen`, and the profit layout (dark field, rising green candles, an up arrow). `screenPeakLuma(kind)` returns the brightest texel's luma. `screenFollowFactor(material, base)` as in design "Files and interfaces".
    - `LaptopScreenFace.tsx`: the plane of the design that finds the block named by `followBlock` with `scene.getObjectByName`, uses the fixed base of that block, sets its colour to `screenFollowFactor`, renders dark when the block or a `MeshLambertMaterial` is missing, and writes nothing to the block.
  - Exit check: `npx vitest --run src/world/art/laptopScreens.test.ts` → pass (deterministic; size and colour space; `redText` and `redFrozen` share the frozen layout; `greenProfit` mostly green, the frozen kinds mostly red; `screenPeakLuma` per kind reported for the R3.1 check in task 5; texture width follows `aspect`; `screenFollowFactor` clamps to [0, 1] and is 0 for an undefined or non-Lambert material); Green.
  - Handoff evidence: commit `case-01-environment-art/3: per-state laptop screen graphics`. When `ART_OUT_DIR` is set, the test also writes each texture as a PNG through a minimal encoder built on `node:zlib` (no new package), and the PR shows them; otherwise the textures are first seen in task 5's S-04, S-08 and S-09 captures. Note fields as in Conventions; Try it: run the test file; Open: the peak luma chosen for `redText`.
  - _Requirements: 5.1, 5.2, 5.3, 5.7, 10.1_

- [ ] 4. Draw the photos (P1)

  - Parallel: 4.1 and 4.2 own disjoint files and need nothing from this spec, so they run in wave 0. Start condition for both: the spec owner has named the two reference games (requirements OQ-1).

  - [ ] 4.1 Draw the two Magnifier_Photos
    - ID: case-01-environment-art/4.1
    - Covers: R6.1, R6.2, R6.3, R6.5, R6.7; design A-11, A-12, DD-4
    - Depends on: none
    - Owns: `src/ui/overlays/photos/ExpertPhotoArt.tsx`, `src/ui/overlays/photos/OfficerPhotoArt.tsx`, `src/ui/overlays/photos/magnifierPhotos.test.tsx`, and only if a raster photo is chosen (design DD-4): `src/ui/overlays/photos/assets/expert-quang.webp`, `src/ui/overlays/photos/assets/officer-hung.webp`, `src/ui/overlays/photos/assets/assets.d.ts`
    - Work: `ExpertPhotoArt({ label, found })` and `OfficerPhotoArt({ label, accountText, marked })` at 480 × 360, each as vector SVG or as a WebP under design DD-4 (`img` with empty `alt`, imported through `assets/assets.d.ts`, which this task writes as `declare module '*.webp'`), with the signatures of design "Files and interfaces", and `EXPERT_FEATURES` and `OFFICER_FEATURES` giving each Sign's visible centre, within 12 px of its rectangle centre. Each root carries `role="img"` and `aria-label={label}`. Original, fictional people; an invented insignia. The officer name plate is `aria-hidden` DOM text and the account strip is DOM text that renders `accountText` and is not `aria-hidden`, both inside their rectangles, as today. No `id`, `data-testid` or `data-evidence`. The found and marked styling matches what `ExpertPhoto` and `OfficerPhoto` show today.
    - Exit check: `npx vitest --run src/ui/overlays/photos/magnifierPhotos.test.tsx` → pass (each feature point within 12 px of its `hitAreas.ts` rectangle centre and at least 8 px from each edge; root `role="img"` with the given label; account strip renders `accountText` and is not `aria-hidden`; no `id`, `data-testid` or `data-evidence` in the markup; a vector photo has a 480 × 360 viewBox; a raster photo renders in a 480 × 360 box as an `img` with empty `alt` under the `role="img"` root); for each raster file, its pixel size is at least 1200 × 900 and its file size at most 150 kB; `git status --short src/ui/overlays/photos` lists no image file outside Owns; Green.
    - Handoff evidence: commit `case-01-environment-art/4.1: expert and officer photos`. For a raster photo, the PR states who made it and how and attaches the source or layered working file (R10.4). The images are first seen under the lens in task 6's S-14 and S-15 captures; this PR lists `EXPERT_FEATURES` and `OFFICER_FEATURES` beside the rectangle centres. Note fields as in Conventions; Try it: run the test file; Open: how each image avoids the reference games.
    - _Requirements: 6.1, 6.2, 6.3, 6.5, 6.7_

  - [ ] 4.2 Draw the Family_Photo
    - ID: case-01-environment-art/4.2
    - Covers: R6.1, R6.2, R6.6, R6.7; design A-13, DD-4
    - Depends on: none
    - Owns: `src/ui/overlays/photos/FamilyPhotoArt.tsx`, `src/ui/overlays/photos/FamilyPhotoArt.test.tsx`, and only if a raster photo is chosen (design DD-4): `src/ui/overlays/photos/assets/family-lan-minh.webp`
    - Work: `FamilyPhotoArt()` at the 220 × 175 size of the current frame, as vector SVG or as a WebP under design DD-4: Ms. Lan with her adult son Minh, warm, original and fictional. No text in the image; the caption stays DOM in `Cabinet.tsx`. A raster photo is an `img` with empty `alt` that fills the frame width as the SVG does, with inline `display: block; width: 100%; height: auto; aspect-ratio: 220 / 175` (`.cabinet-portrait-frame svg` styles only `svg`, and `src/ui/theme/**` is not edited). It imports through `src/ui/overlays/photos/assets/assets.d.ts`, which task 4.1 writes only if 4.1 chooses raster, so a raster photo is used only on a base that contains that file; on any other base this task draws vector SVG.
    - Exit check: `npx vitest --run src/ui/overlays/photos/FamilyPhotoArt.test.tsx` → pass (vector: viewBox 220 × 175 and no `text` element; raster: an `img` with empty `alt` and those inline styles; no `id`); for a raster file, its pixel size is at least 550 × 438 and its file size at most 150 kB; `git status --short src/ui/overlays/photos` lists no image file outside Owns; Green.
    - Handoff evidence: commit `case-01-environment-art/4.2: family photo`. For a raster photo, the PR states who made it and how and attaches the source or layered working file (R10.4). Note fields as in Conventions; Try it: run the test file; Open: none expected.
    - _Requirements: 6.1, 6.2, 6.6, 6.7_

- [ ] 5. Wire the World art in its turn (P0)
  - ID: case-01-environment-art/5
  - Covers: R1.2, R1.6, R3.1, R4.1, R4.2, R4.3, R4.5, R5.1, R5.2, R5.4, R5.7, R8.1, R8.2, R8.3, R8.6, R10.2, R10.3, R10.4; design A-5, A-6, A-8, A-9, A-10, "Ownership and turns" J-3, J-8
  - Depends on: 2, 3. Tasks 5 and 6 never write `CREDITS.md` at the same time; whichever is open second waits for the other to merge (J-8).
  - Owns: `src/world/art/PresentArtProps.tsx`, `src/world/art/FlashbackArtProps.tsx`, `src/world/assets/CREDITS.md` (append only, J-8 turn)
  - Parallel: wave 2, alone in this spec; it runs beside `rewind-and-debrief/11.1` to 11.3, whose Owns are disjoint. If it starts before `rewind-and-debrief/11.3`, 11.3 can adopt J-3 in its own turn.
  - Work:
    - `PresentArtProps.tsx`: mount `LaptopScreenFace` with `kind="redText"`, `followBlock="laptop-screen"`, `width 0.30`, `height 0.20`, 2 mm in front of the `laptop-line-*` bars.
    - `FlashbackArtProps.tsx`: replace the four art bars with `LaptopScreenFace` keyed by `look.laptop`, following `fb-laptop-screen`, `width 0.30`, `height 0.225`; add the `phone` prop (default `'inline'`) and export `FlashbackArtPhone`, keeping the phone's Contact_Shadow in `FlashbackArtProps`; match the intact passbook to the 23:40 halves where S-08 shows a difference (A-9); add the A-10 decal only if S-08 needs it. Adds no rain and nothing that moves on its own (R1.6); the 23:15 rain is J-5.
    - J-3: send the blocking example of design J-3 to the `rewind-and-debrief` owner; edit no file of that spec. R5.5 is not delivered by this task; task 7 checks it.
    - J-8: run the writer check of design J-8. (a) If it finds an open branch (design J-8: head not an ancestor of `origin/main`, uncommitted worktree changes, or an open PR) for `rewind-and-debrief/10.1`, `-10`, `-13.3` or `-13`, send these lines to that implementer and do not edit `CREDITS.md`; the handoff note names the branch and the head SHA the lines were sent to. (b) Otherwise, if task 6 has an open `CREDITS.md` change, wait until it merges, then run the check again. (c) Otherwise append `lightPools.ts`, `laptopScreens.ts` and `LaptopScreenFace.tsx` to `src/world/assets/CREDITS.md` as original work. The handoff note quotes the check output and says whether (a), (b) or (c) happened. The external-asset table stays empty.
  - Exit check: `npx vitest --run src/world/flashback src/world/art` → pass, `flashbackBlocks.test.ts` and `roomLook.test.ts` unchanged; `npm run build`, then `npm run test:e2e` → pass, the `rewind-and-debrief` journeys included; `npm run build` output shows the JS + CSS gzip growth within the design threshold; the capture run of 1.1 on the head → after PNGs for S-01, S-04, S-08 to S-12 and S-19, the S-01 `laptopScreen` p95 luminance at most the `passbookPool` value at both sizes (R3.1), and the S-19 laptop face no brighter than the bars at the same step on the base (R5.7), all in the PR's `Capture log` section; Green.
  - Handoff evidence: commit `case-01-environment-art/5: wire laptop screens and the flashback phone cluster`. The PR shows the S-04, S-08, S-09 and S-19 Same_Angle_Pairs, the J-3 request (link or text) and the J-8 turn check output. Note fields as in Conventions; Try it: `npm run build && npm run preview`, play to the Reconstruct press and watch the laptop turn from green to red in Beat 3; Open: whether J-3 and J-5 have an owner decision.
  - Review: required. A Reviewer checks R4.1, R5.1 and R5.2 on the pairs, and R3.1 on S-01 with the frozen screen mounted.
  - _Requirements: 1.2, 1.6, 3.1, 4.1, 4.2, 4.3, 4.5, 5.1, 5.2, 5.4, 5.7, 8.1, 8.2, 8.3, 8.6, 10.2, 10.3, 10.4_

- [ ] 6. Wire the photos in their turn (P1)
  - ID: case-01-environment-art/6
  - Covers: R6.3, R6.4, R6.5, R6.6, R7.1, R7.2, R7.3, R9.1, R10.4; design A-11, A-12, A-13, "Ownership and turns" J-7, J-8, DD-5
  - Depends on: 1.1, 1.2, 4.1, 4.2
  - Owns: `src/ui/overlays/Laptop.tsx`, `src/ui/overlays/Laptop.test.tsx`, `src/ui/overlays/phone/Thread2.tsx`, `src/ui/overlays/phone/Thread2.test.tsx`, `src/ui/overlays/Cabinet.tsx`, `src/ui/overlays/Cabinet.test.tsx` (J-7 turn), `src/world/assets/CREDITS.md` (append only, J-8 turn)
  - Parallel: wave 1 beside 2 (disjoint Owns). Tasks 5 and 6 never write `CREDITS.md` at the same time; whichever is open second waits for the other to merge (J-8).
  - Work:
    - Start only when the `investigation-room` owner has written "turn given to case-01-environment-art/6" in this task's PR (J-7).
    - Swap each photo whose keep criterion holds on the S-14, S-15 or S-16 pair: `ExpertPhoto` → `ExpertPhotoArt`, `OfficerPhoto` → `OfficerPhotoArt` (which removes the duplicated `officer-account-line` id), the cabinet SVG → `FamilyPhotoArt`. The call sites pass `label={t(language, UI_KEYS.laptopExpertPhoto)}` and `found`, or `label={t(language, UI_KEYS.thread2IdPhoto)}`, `accountText={t(language, UI_KEYS.thread2Account)}` and `marked`; `role="img"` and `aria-label` move to the art component's root, the size stays. A photo whose criterion fails stays as it is, and the PR's `Capture log` section says so.
    - `magnifier-hits.spec.ts` (task 1.2) is not edited: it clicks the rectangle centres, where R6.3 puts each drawn Sign.
    - J-8: run the writer check of design J-8. (a) If it finds an open branch (design J-8: head not an ancestor of `origin/main`, uncommitted worktree changes, or an open PR) for `rewind-and-debrief/10.1`, `-10`, `-13.3` or `-13`, send these lines to that implementer and do not edit `CREDITS.md`; the handoff note names the branch and the head SHA the lines were sent to. (b) Otherwise, if task 5 has an open `CREDITS.md` change, wait until it merges, then run the check again. (c) Otherwise append the photo files this task actually swapped in (and any raster file they use, with its maker, R10.4) to `src/world/assets/CREDITS.md` as original work. The handoff note quotes the check output and says whether (a), (b) or (c) happened.
  - Exit check: `npx vitest --run src/ui/overlays` → pass; `npm run build`, then `npm run test:e2e -- tests/e2e/environment-art/magnifier-hits.spec.ts tests/e2e/readability.spec.ts tests/e2e/focus-safety.spec.ts tests/e2e/trap-one-click.spec.ts` → pass; the capture run of 1.1 on the head → after PNGs for S-14, S-15 and S-16; Green.
  - Handoff evidence: commit `case-01-environment-art/6: wire the redrawn photos`. The PR shows the S-14 to S-16 pairs, quotes the J-7 turn line and the J-8 turn check output, and has a `Capture log` section. Note fields as in Conventions; Try it: open the laptop tab 2 and phone thread 2, turn the magnifier on with M and click each sign; Open: any photo kept as before.
  - Review: required. A Reviewer checks R6.1 and R6.6 on the pairs.
  - _Requirements: 6.3, 6.4, 6.5, 6.6, 7.1, 7.2, 7.3, 9.1, 10.4_

- [ ] 7. QA the round: images, interaction and performance
  - ID: case-01-environment-art/7
  - Covers: R2.4, R3.1, R4.1, R5.5, R5.6, R6.1, R7.1, R7.4, R8.7, R9.2, R10.4, R11.1, R11.2, R11.3, R11.4, R11.5; design "Measurement", "Keep or drop", "Ownership and turns" J-8, requirements "Criteria awaiting a human look on a real device"
  - Depends on: 1.1, 1.2, 2, 3, 5. The P1 part also needs 6; if 6 has not merged, the P1 part records "P1 deferred" and the P0 part still runs.
  - Owns: `.kiro/specs/case-01-environment-art/capture-log.md`
  - Parallel: wave 3, alone.
  - Work:
    - On one `main` head that contains every merged task of this spec, run the capture and probe journeys on the same Capture_Machine as 1.1, and the full `npm run test:e2e`.
    - Copy the `Capture log` section of every merged task PR of this spec into `capture-log.md`, then append: the after row of every Shot, the comparison with the 1.1 baseline against each threshold, the keep or drop result per asset row A-1 to A-13, every HUD or menu bug seen at either size (R9.2), and whether `rewind-and-debrief/11.3` and J-3 had landed (S-10, S-11). If 11.3 merged without J-3, record a finding against `FlashbackProps.tsx` for the `rewind-and-debrief` owner (repro: S-10, the art phone stays still while the phone block moves) and mark R5.5 "blocked on J-3", not a P0 failure; if 11.3 has not merged, mark R5.5 and R5.6 "awaiting 11.3".
    - Credits (R10.4, design J-8): on the QA head, for each of `lightPools.ts`, `laptopScreens.ts`, `LaptopScreenFace.tsx` and, for each photo task 6 swapped in, its file (`ExpertPhotoArt.tsx`, `OfficerPhotoArt.tsx`, `FamilyPhotoArt.tsx`) and any raster file it uses (`expert-quang.webp`, `officer-hung.webp`, `family-lan-minh.webp`), run `git grep -n -F -e <name> -- src/world/assets/CREDITS.md`. Empty output means the name is missing: record a finding (repro: that command on the QA head) for the task that supplied the name (5 for the World files, 6 for the photo files). That task appends the line in a follow-up PR in the J-8 turn: path (c) once the `rewind-and-debrief` branch it sent the lines to has merged, path (a) again while that branch is still open.
    - With Reduce effects on, check in S-11 that nothing the Art_Pass added moves, and with the Beat 3 shake on, that the DOM Evidence_Text boxes keep their place (R8.7, as `rewind-and-debrief/14.3` does).
  - Exit check: `npm run build`, then `npm run test:e2e` → pass; the capture and probe runs → a PNG or note for every Shot at both sizes; every threshold row shows pass, drop or an owner decision; every credit name has a `git grep` hit or a recorded finding; Green.
  - Handoff evidence: commit `case-01-environment-art/7: capture round QA`. The PR body is the review trace: requirement → design row → task commit → Same_Angle_Pair or journey → result, with repro steps for every finding. Note fields as in Conventions; Try it: the capture commands of Conventions; Open: the criteria still waiting for a human look.
  - Review: required. The Reviewer plays the build once on a desktop screen at each viewport, Reduce effects off and on, and signs off each criterion in requirements "Criteria awaiting a human look on a real device".
  - _Requirements: 2.4, 3.1, 4.1, 5.5, 5.6, 6.1, 7.1, 7.4, 8.7, 9.2, 10.4, 11.1, 11.2, 11.3, 11.4, 11.5_

## Notes

- **Branches made before this spec merged.** `task/case-01-environment-art-p0` and `-p1` were created from `5e433bb` and named by priority. Each commit on them is reviewed and merged as one task of this plan (rebased first onto a `main` that contains this spec and every task in its **Depends on**, with its own handoff note and `Capture log` section, in **Depends on** order). Uncommitted or untracked work in their worktrees belongs to no task until it is committed as one. Work for a task whose Owns include another spec's file (task 6: J-7) does not merge before that turn is given. Renaming or splitting the branches is the integrator's call.
- **Who may be assigned.** Before assigning any task, the integrator runs `git fetch origin`, then, for every ref printed by `git for-each-ref --format='%(refname:short)' 'refs/heads/task/case-01-environment-art-*' 'refs/remotes/origin/task/case-01-environment-art-*'`, runs `git diff --name-only origin/main...<ref>` (branch names such as `-p0` and `-p1` do not say which task's files they hold), and, for every worktree in `git worktree list`, runs `git -C <worktree> status --short --untracked-files=all` (without that flag an untracked folder shows as one line). A task is not assignable if any of its Owns paths appears in either output, committed or not. The one exception is `src/world/assets/CREDITS.md` changed in a `rewind-and-debrief` worktree: design J-8 settles that writer, and tasks 5 and 6 stay assignable. The list read when the docs PR of this spec was opened is in that PR's body, stamped with the time and SHAs it was read at; this file records no snapshot, because it goes stale as soon as a branch moves.
- **Safe in parallel, per wave** (disjoint Owns, dependencies met):
  - Wave 0: 1.1, 1.2, 3, 4.1, 4.2.
  - Wave 1: 2, 6.
  - Wave 2: 5.
  - Wave 3: 7.
- **One writer at a time.** These files are owned by tasks in different waves: `src/world/art/PresentArtProps.tsx` (2, then 5), `src/world/assets/CREDITS.md` (5 and 6, never at the same time: whichever is open second waits for the other to merge, each in the J-8 turn), `.kiro/specs/case-01-environment-art/capture-log.md` (1.1, then 7).
- **Order with `rewind-and-debrief`.** Checkpoint `rewind-and-debrief/8` merged on `main` in PR #47 (`5e433bb`), so `rewind-and-debrief/10.1`, `11.1`, `11.2` and `11.3` may start at any time. Which `rewind-and-debrief` branches are open is read with the J-8 listing, not from this file. Task 5 sends the J-3 request to the implementer of `rewind-and-debrief/11.3` as soon as it starts; if `rewind-and-debrief/11.3` has already merged, J-3 takes its follow-up path. Tasks 2, 3 and 5 edit no file that `rewind-and-debrief/11.1`, `11.2` or `11.3` owns, so they run beside them. `src/world/assets/CREDITS.md` follows the J-8 turn and writer check with `rewind-and-debrief/10.1` and `rewind-and-debrief/13.3`.
- **Order with `investigation-room`.** Task 6 waits for the J-7 turn. No other task edits an `investigation-room` file.
- **Outside this plan** (not code): the owner decisions on requirements OQ-1 to OQ-4 and on J-3 and J-5.

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1.1", "1.2", "3", "4.1", "4.2"] },
    { "id": 1, "tasks": ["2", "6"] },
    { "id": 2, "tasks": ["5"] },
    { "id": 3, "tasks": ["7"] }
  ]
}
```
