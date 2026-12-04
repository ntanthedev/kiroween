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

- **Base.** No task starts before the docs PR that adds this spec has merged on `main`. A task's base is a `main` commit that contains that PR and every task in its **Depends on**.
- **Branch and worktree** (AGENTS.md): `git worktree add -b task/case-01-environment-art-<id> ../kiroween-case-01-environment-art-<id> <BASE>`, then `npm ci`. One writer per branch. Edit only the paths in **Owns**; if another file must change, stop and send a blocking example to the spec owner.
- **Depends on.** A bare ID is a task of this spec (`2` means `case-01-environment-art/2`). Tasks of other specs are written in full (`rewind-and-debrief/11.3`).
- **Join points.** Files of other specs are changed only as design "Ownership and turns" sets out (J-1 to J-11). A task that owns a join-point file (6 for J-7, 5 for J-8) writes it only after the turn condition in its row holds, and quotes that condition in its handoff note.
- **Files that stay with other specs.** No task edits `src/engine/**`, `src/cases/**`, `src/locales/**`, `src/interaction/**`, `src/presentation/**`, `src/app/**`, `src/world/room/**`, `src/world/flashback/**`, `src/world/scares/**`, `src/ui/magnifier/**`, `src/ui/hud/**`, `src/ui/screens/**`, `src/ui/pause/**`, `src/ui/theme/**`, `tests/e2e/helpers/**`, `package.json` or any file under `.kiro/` other than `.kiro/specs/case-01-environment-art/capture-log.md`.
- **Green** means `npm run typecheck`, `npm run test`, `npm run lint` and `npm run build` all exit 0. A journey is run as `npm run build`, then the listed `npm run test:e2e -- <file>` command.
- **Captures.** `ART_CAPTURE=1 npm run test:e2e -- tests/e2e/environment-art/capture.spec.ts --project=chromium-headless --headed` writes PNGs to `test-results/environment-art/<sha>/<shot>-<width>x<height>.png`. `ART_PERF=1 npm run test:e2e -- tests/e2e/environment-art/perf.spec.ts --project=chromium-headless --headed` writes the probe numbers next to them. Both run on the Capture_Machine; CI skips them. PNGs are attached to the task PR, and the capture log records their names and SHA-256.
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
      - `shots.ts`: the Shot list S-01 to S-18 of the design as data (pose or screen, state, Reduce effects, the requirement IDs it checks), plus the crop boxes for R2.2 at both sizes.
      - `capture.spec.ts`, skipped unless `ART_CAPTURE=1`: reach each Shot with keys and mouse through `playToRoom`, `walkTo`, `openObject` and `playToAct3Handoff` from `tests/e2e/helpers/journey.ts` (read-only, J-9), wait for `data-camera` to be still, and save a page screenshot at 1280 × 720 and 1920 × 1080. ACT3 Shots advance Beats with the Beat_Panel controls and `page.clock`. A Shot that cannot be reached on the base is saved as a text note "not reachable: <reason>", not skipped silently.
      - `perfProbe.ts` and `perf.spec.ts`, skipped unless `ART_PERF=1`: the init-script probe and the sampling of design "Measurement" at S-01, S-02, S-06, S-07, S-08 and S-09.
      - `capture-log.md`: the Capture_Machine fields, the base SHA, one row per Shot and viewport (PNG name, SHA-256, probe numbers, crop contrast for S-07), the `dist/assets` sizes from `npm run build`, the 23:15 window result for requirements OQ-4, and any HUD or menu bug seen (R9.2) with its steps.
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
  - Covers: R1.1, R1.3, R1.4, R1.5, R2.1, R2.2, R2.3, R3.1, R3.2, R3.3, R3.4, R3.5, R4.4, R8.4, R8.5, R10.1, R11.4; design A-1, A-2, A-3, A-4, A-7, "Layering of the window", DD-1
  - Depends on: 1.1
  - Owns: `src/world/art/lightPools.ts`, `src/world/art/lightPools.test.ts`, `src/world/art/RoomArchitectureArt.tsx`, `src/world/art/PresentArtProps.tsx`
  - Parallel: runs beside 6 (disjoint Owns). Task 5 writes `PresentArtProps.tsx` after this task has merged.
  - Work:
    - `lightPools.ts`: the four textures of design "Files and interfaces", deterministic, built with `createPrng`.
    - `PresentArtProps.tsx`: the cold shade decal on the Desk top around the torn passbook (A-1), the brighter paper core by colour, the contact cores under the toppled chair (A-3), and the longer lit phone edge and shelf spot (A-7).
    - `RoomArchitectureArt.tsx`: the floor shade decal (A-2), the Family_Corner edge colours (A-2), the contact cores under the Desk legs and the wastebasket (A-3), and the glass layer at `minZ + 0.034` (A-4).
    - Every new mesh has `raycast={noRaycast}`; no light is added; nothing lies on the 0.6 m strip of the x = −1.1 walk line; nothing glows.
  - Exit check: `npx vitest --run src/world/art/lightPools.test.ts src/world/art/proceduralTextures.test.ts` → pass; `npm run build`, then `npm run test:e2e` → pass, the spawn-walk and readability journeys included; `git diff --stat <base>` lists only Owns; the capture and probe runs of 1.1 on the head → after PNGs for S-01 to S-07 and probe numbers within the design thresholds, or a drop entry per item over a threshold (R11.4); Green.
  - Handoff evidence: commit `case-01-environment-art/2: 23:40 light pools, contact and window glass`. The PR shows the S-01 to S-07 Same_Angle_Pairs side by side at both sizes and the probe table. Note fields as in Conventions; Try it: `npm run build && npm run preview`, click Start, enter the room and walk to the Desk; Open: any item dropped.
  - Review: required. A Reviewer checks R3.1 (passbook first from the door) and R2.4 on the pairs.
  - _Requirements: 1.1, 1.3, 1.4, 1.5, 2.1, 2.2, 2.3, 3.1, 3.2, 3.3, 3.4, 3.5, 4.4, 8.4, 8.5, 10.1, 11.4_

- [ ] 3. Build the per-state laptop Screen_Graphics (P0)
  - ID: case-01-environment-art/3
  - Covers: R5.1, R5.2, R5.3, R5.7, R10.1; design A-5, A-6, "Files and interfaces" (`laptopScreens.ts`, `LaptopScreenFace.tsx`), DD-2, DD-3
  - Depends on: none
  - Owns: `src/world/art/laptopScreens.ts`, `src/world/art/laptopScreens.test.ts`, `src/world/art/LaptopScreenFace.tsx`
  - Parallel: wave 0 beside 1.1, 1.2, 4.1 and 4.2. Mounts nothing; task 5 mounts `LaptopScreenFace`.
  - Work:
    - `laptopScreens.ts`: `laptopScreenTexture(kind)` for `redText`, `greenProfit` and `redFrozen` at 256 × 160, glyph-free: the frozen layout (red field, white padlock, a balance bar struck through, a warning triangle) shared by `redText` and `redFrozen`, and the profit layout (dark field, rising green candles, an up arrow). `screenPeakLuma(kind)` returns the brightest texel's luma.
    - `LaptopScreenFace.tsx`: the plane of the design that follows the brightness of the block named by `followBlock` and writes nothing to it.
  - Exit check: `npx vitest --run src/world/art/laptopScreens.test.ts` → pass (deterministic; size and colour space; `redText` and `redFrozen` share the frozen layout; `greenProfit` mostly green, the frozen kinds mostly red; `screenPeakLuma` per kind reported for the R3.1 check in task 5); Green.
  - Handoff evidence: commit `case-01-environment-art/3: per-state laptop screen graphics`. The PR shows the three textures as PNG dumps from the test. Note fields as in Conventions; Try it: run the test file; Open: the peak luma chosen for `redText`.
  - _Requirements: 5.1, 5.2, 5.3, 5.7, 10.1_

- [ ] 4. Draw the photos (P1)

  - Parallel: 4.1 and 4.2 own disjoint files and need nothing from this spec, so they run in wave 0. Start condition for both: the spec owner has named the two reference games (requirements OQ-1).

  - [ ] 4.1 Draw the two Magnifier_Photos
    - ID: case-01-environment-art/4.1
    - Covers: R6.1, R6.2, R6.3, R6.5, R6.7; design A-11, A-12, DD-4
    - Depends on: none
    - Owns: `src/ui/overlays/photos/ExpertPhotoArt.tsx`, `src/ui/overlays/photos/OfficerPhotoArt.tsx`, `src/ui/overlays/photos/magnifierPhotos.test.tsx`
    - Work: `ExpertPhotoArt({ found })` and `OfficerPhotoArt({ marked })` as vector SVG at 480 × 360, with `EXPERT_FEATURES` and `OFFICER_FEATURES` giving each Sign's visible centre. Original, fictional people; an invented insignia. The officer name plate and account strip stay `aria-hidden` DOM text inside their rectangles. No `id`, `data-testid` or `data-evidence`. The found and marked styling matches what `ExpertPhoto` and `OfficerPhoto` show today.
    - Exit check: `npx vitest --run src/ui/overlays/photos/magnifierPhotos.test.tsx` → pass (each feature point inside its `hitAreas.ts` rectangle and at least 8 px from each edge; no `id`, `data-testid` or `data-evidence` in the markup; viewBox 480 × 360); Green.
    - Handoff evidence: commit `case-01-environment-art/4.1: expert and officer photos`. The PR shows each photo at 1× and the lens view of each Sign rendered from a test page. Note fields as in Conventions; Try it: run the test file; Open: how each image avoids the reference games.
    - _Requirements: 6.1, 6.2, 6.3, 6.5, 6.7_

  - [ ] 4.2 Draw the Family_Photo
    - ID: case-01-environment-art/4.2
    - Covers: R6.1, R6.2, R6.6, R6.7; design A-13, DD-4
    - Depends on: none
    - Owns: `src/ui/overlays/photos/FamilyPhotoArt.tsx`, `src/ui/overlays/photos/FamilyPhotoArt.test.tsx`
    - Work: `FamilyPhotoArt()` as vector SVG with the 220 × 175 viewBox of the current frame: Ms. Lan with her adult son Minh, warm, original and fictional. No text in the image; the caption stays DOM in `Cabinet.tsx`.
    - Exit check: `npx vitest --run src/ui/overlays/photos/FamilyPhotoArt.test.tsx` → pass (viewBox 220 × 175; no `text` element; no `id`); Green.
    - Handoff evidence: commit `case-01-environment-art/4.2: family photo`. Note fields as in Conventions; Try it: run the test file; Open: none expected.
    - _Requirements: 6.1, 6.2, 6.6, 6.7_

- [ ] 5. Wire the World art in its turn (P0)
  - ID: case-01-environment-art/5
  - Covers: R1.2, R3.1, R4.1, R4.2, R4.3, R4.5, R5.1, R5.2, R5.4, R5.5, R5.7, R8.1, R8.2, R8.3, R8.6, R10.2, R10.3, R10.4; design A-5, A-6, A-8, A-9, A-10, "Ownership and turns" J-3, J-8
  - Depends on: 2, 3
  - Owns: `src/world/art/PresentArtProps.tsx`, `src/world/art/FlashbackArtProps.tsx`, `src/world/assets/CREDITS.md` (append only, J-8 turn)
  - Parallel: wave 2, alone in this spec; it runs beside `rewind-and-debrief/11.1` to 11.3, whose Owns are disjoint. If it starts before `rewind-and-debrief/11.3`, 11.3 can adopt J-3 in its own turn.
  - Work:
    - `PresentArtProps.tsx`: mount `LaptopScreenFace` with `kind="redText"`, `followBlock="laptop-screen"`, 2 mm in front of the `laptop-line-*` bars.
    - `FlashbackArtProps.tsx`: replace the four art bars with `LaptopScreenFace` keyed by `look.laptop`, following `fb-laptop-screen`; add the `phone` prop (default `'inline'`) and export `FlashbackArtPhone`, keeping the phone's Contact_Shadow in `FlashbackArtProps`; match the intact passbook to the 23:40 halves where S-08 shows a difference (A-9); add the A-10 decal only if S-08 needs it.
    - J-3: send the blocking example of design J-3 to the `rewind-and-debrief` owner; edit no file of that spec.
    - J-8: under the J-8 turn condition, append to `src/world/assets/CREDITS.md` the new art files (`lightPools.ts`, `laptopScreens.ts`, `LaptopScreenFace.tsx`) as original work; otherwise hand the lines to the open RD task's implementer. The external-asset table stays empty.
  - Exit check: `npx vitest --run src/world/flashback src/world/art` → pass, `flashbackBlocks.test.ts` and `roomLook.test.ts` unchanged; `npm run build`, then `npm run test:e2e` → pass, the `rewind-and-debrief` journeys included; `npm run build` output shows the JS + CSS gzip growth within the design threshold; the capture run of 1.1 on the head → after PNGs for S-01, S-04 and S-08 to S-12; Green.
  - Handoff evidence: commit `case-01-environment-art/5: wire laptop screens and the flashback phone cluster`. The PR shows the S-04, S-08 and S-09 Same_Angle_Pairs, the J-3 request (link or text) and the J-8 turn check output. Note fields as in Conventions; Try it: `npm run build && npm run preview`, play to the Reconstruct press and watch the laptop turn from green to red in Beat 3; Open: whether J-3 and J-5 have an owner decision.
  - Review: required. A Reviewer checks R4.1, R5.1 and R5.2 on the pairs, and R3.1 on S-01 with the frozen screen mounted.
  - _Requirements: 1.2, 3.1, 4.1, 4.2, 4.3, 4.5, 5.1, 5.2, 5.4, 5.5, 5.7, 8.1, 8.2, 8.3, 8.6, 10.2, 10.3, 10.4_

- [ ] 6. Wire the photos in their turn (P1)
  - ID: case-01-environment-art/6
  - Covers: R6.3, R6.4, R6.5, R6.6, R7.1, R7.2, R7.3, R9.1; design A-11, A-12, A-13, "Ownership and turns" J-7, DD-5
  - Depends on: 1.1, 1.2, 4.1, 4.2
  - Owns: `src/ui/overlays/Laptop.tsx`, `src/ui/overlays/Laptop.test.tsx`, `src/ui/overlays/phone/Thread2.tsx`, `src/ui/overlays/phone/Thread2.test.tsx`, `src/ui/overlays/Cabinet.tsx`, `src/ui/overlays/Cabinet.test.tsx` (J-7 turn), `tests/e2e/environment-art/magnifier-hits.spec.ts`
  - Parallel: wave 1 beside 2 (disjoint Owns). It writes `magnifier-hits.spec.ts` after 1.2 has merged.
  - Work:
    - Start only when the `investigation-room` owner has written "turn given to case-01-environment-art/6" in this task's PR (J-7).
    - Swap each photo whose keep criterion holds on the S-14, S-15 or S-16 pair: `ExpertPhoto` → `ExpertPhotoArt`, `OfficerPhoto` → `OfficerPhotoArt` (which removes the duplicated `officer-account-line` id), the cabinet SVG → `FamilyPhotoArt`. Keep `role="img"`, `aria-label`, size and the `found` or `marked` props. A photo whose criterion fails stays as it is, and the log says so.
    - `magnifier-hits.spec.ts`: click the visible centres from `EXPERT_FEATURES` and `OFFICER_FEATURES` for the swapped photos; keep the rectangle centres for the others.
  - Exit check: `npx vitest --run src/ui/overlays` → pass; `npm run build`, then `npm run test:e2e -- tests/e2e/environment-art/magnifier-hits.spec.ts tests/e2e/readability.spec.ts tests/e2e/trap-one-click.spec.ts` → pass; the capture run of 1.1 on the head → after PNGs for S-14, S-15 and S-16; Green.
  - Handoff evidence: commit `case-01-environment-art/6: wire the redrawn photos`. The PR shows the S-14 to S-16 pairs and quotes the J-7 turn line. Note fields as in Conventions; Try it: open the laptop tab 2 and phone thread 2, turn the magnifier on with M and click each sign; Open: any photo kept as before.
  - Review: required. A Reviewer checks R6.1 and R6.6 on the pairs.
  - _Requirements: 6.3, 6.4, 6.5, 6.6, 7.1, 7.2, 7.3, 9.1_

- [ ] 7. QA the round: images, interaction and performance
  - ID: case-01-environment-art/7
  - Covers: R2.4, R3.1, R4.1, R5.5, R5.6, R6.1, R7.1, R7.4, R8.7, R9.2, R11.1, R11.2, R11.3, R11.4, R11.5; design "Measurement", "Keep or drop", requirements "Criteria awaiting a human look on a real device"
  - Depends on: 1.1, 1.2, 2, 3, 5. The P1 part also needs 6; if 6 has not merged, the P1 part records "P1 deferred" and the P0 part still runs.
  - Owns: `.kiro/specs/case-01-environment-art/capture-log.md`
  - Parallel: wave 3, alone.
  - Work:
    - On one `main` head that contains every merged task of this spec, run the capture and probe journeys on the same Capture_Machine as 1.1, and the full `npm run test:e2e`.
    - Append to the log: the after row of every Shot, the comparison with the 1.1 baseline against each threshold, the keep or drop result per asset row A-1 to A-13, every HUD or menu bug seen at either size (R9.2), and whether `rewind-and-debrief/11.3` and J-3 had landed (S-10, S-11).
    - With Reduce effects on, check in S-11 that nothing the Art_Pass added moves, and with the Beat 3 shake on, that the DOM Evidence_Text boxes keep their place (R8.7, as `rewind-and-debrief/14.3` does).
  - Exit check: `npm run build`, then `npm run test:e2e` → pass; the capture and probe runs → a PNG or note for every Shot at both sizes; every threshold row shows pass, drop or an owner decision; Green.
  - Handoff evidence: commit `case-01-environment-art/7: capture round QA`. The PR body is the review trace: requirement → design row → task commit → Same_Angle_Pair or journey → result, with repro steps for every finding. Note fields as in Conventions; Try it: the capture commands of Conventions; Open: the criteria still waiting for a human look.
  - Review: required. The Reviewer plays the build once on a desktop screen at each viewport, Reduce effects off and on, and signs off each criterion in requirements "Criteria awaiting a human look on a real device".
  - _Requirements: 2.4, 3.1, 4.1, 5.5, 5.6, 6.1, 7.1, 7.4, 8.7, 9.2, 11.1, 11.2, 11.3, 11.4, 11.5_

## Notes

- **Assignable at once** (base: `main` with this spec merged): 1.1 and 3. 1.2 can also start. 4.1 and 4.2 wait for requirements OQ-1.
- **Safe in parallel, per wave** (disjoint Owns, dependencies met):
  - Wave 0: 1.1, 1.2, 3, 4.1, 4.2.
  - Wave 1: 2, 6.
  - Wave 2: 5.
  - Wave 3: 7.
- **One writer at a time.** These files are owned by tasks in different waves: `src/world/art/PresentArtProps.tsx` (2, then 5), `tests/e2e/environment-art/magnifier-hits.spec.ts` (1.2, then 6), `.kiro/specs/case-01-environment-art/capture-log.md` (1.1, then 7).
- **Order with `rewind-and-debrief`.** Checkpoint `rewind-and-debrief/8` merged on `main` in PR #47 (`5e433bb`), so `rewind-and-debrief/10.1`, `11.1`, `11.2` and `11.3` may start at any time. Task 5 sends the J-3 request as soon as it starts; if `rewind-and-debrief/11.3` has already merged, J-3 takes its follow-up path. Tasks 2, 3 and 5 edit no file that `rewind-and-debrief/11.1`, `11.2` or `11.3` owns, so they run beside them. `src/world/assets/CREDITS.md` follows the J-8 turn with `rewind-and-debrief/10.1` and `rewind-and-debrief/13.3`.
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
