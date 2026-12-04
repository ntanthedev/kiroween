# Handoff: investigation-room/13, checkpoint IR-M2

What checkpoint 13 delivers, how it was checked and what stays open. Live state is kept in [../rewind-and-debrief/run-state.md](../rewind-and-debrief/run-state.md): current head, CI runs, preview URL, writer and release, next actions. This file does not repeat it.

## Task, Base, Head

- Task: investigation-room/13 (IR `tasks.md`, "Checkpoint IR-M2"), carried by PR #34, branch `integration/ir-m2-checkpoint-13`.
- Base: `main` `e1ec371`. The branch started on `6319faa` and merged `main` `e1ec371` in `5b7a450`.
- Head when this was written (2026-12-04T03:40Z): `5b7a450`. If the head moves, run-state.md has the current one.

## What 12.1 to 12.7 and 13 deliver

No product code changes. The PR adds journeys under `tests/e2e/` and helper changes. It also changes CI and Playwright config, and timeouts on two unit tests.

| Task | File | Proves |
|---|---|---|
| 12.1 | `tests/e2e/helpers/journey.ts`, `navigation.spec.ts` | `walkTo` and `openObject` reach OBJ_01 to OBJ_05 with real keys and mouse; each Object_Screen closes by Esc and by X (R7.4, R10.4, R27.1, R27.10) |
| 12.2 | `locales.spec.ts` | IR-M1 path in VI and EN against `src/locales`, `lang` on the document, Language switch from the Pause_Menu over the OBJ_01 close-up (R25.2, R25.5, R27.6) |
| 12.3 | `reduce-effects.spec.ts` | With Reduce effects on, SCARE_01 still happens at the first OBJ_01 close (R23.5, R27.7) |
| 12.4 | `focus-safety.spec.ts` | TRAP_01: the Transfer_Button never takes focus, E and Enter transfer nothing, Tab reaches it after `[Close / Verify]` (R19.10, R19.13, R27.9) |
| 12.5 | `overlay-lock-matrix.spec.ts` | Pointer Lock rows for the five Object_Screens, the Notebook and the Pause_Menu over an Overlay (R9.3, R9.5, R9.10, R11.4, R13.4, R22.6) |
| 12.6 | `trap-one-click.spec.ts` | One Transfer click, warning, `[Close / Verify]`, one Officer_Finding, CLUE_07 notice (R19.5, R19.6, R19.7, R19.9, R27.11) |
| 12.7 | `readability.spec.ts` | Every `[data-evidence]` element at 1280x720 and 1920x1080 is DOM text, at least 16 px, contrast at least 4.5:1, not covered, flood border included (R24.1 to R24.6) |
| 13 | empty checkpoint commit and `tasks.md` ticks | The merged IR-M2 head passes the exit check |

All journeys run inside the network recorder (R27.8). Also on the branch:

- The `walkTo` fix for slow software WebGL (`e56cd5a`).
- CI e2e in the Playwright container, 5 shards, alongside `check` (`2cccf7b`).
- Traces on the first retry only (`e3514ac`).
- 30 s timeouts for the ESLint boundary test and Property 1 (`305dcb4`).

## Exit checks and their real status

| Check (IR `tasks.md` 13) | Status |
|---|---|
| `npm ci` on the merged head | Exit 0 on `be18a73` (PR body). On `5b7a450`: done inside CI `check` and `e2e`, green |
| `npm run typecheck`, `test`, `lint`, `build` | Local on `be18a73`: all exit 0. The first `test` run had 2 timeouts in `p01-clue-collection.test.ts`; the rerun passed 2780 tests. CI `check` on `5b7a450`: green twice, 3044 tests |
| `npm run test:e2e` locally | 16 passed on `be18a73` (PR body). On `5b7a450`: 16 passed (hardware GPU), plus targeted SwiftShader runs listed in run-state.md |
| `npm run test:e2e` in the CI `e2e` job | Green on `5b7a450`, two full attempts, 16 journeys, no retries. Red on `a3f460e` (walkTo OBJ_02). Run URLs in run-state.md |
| Review: VI and EN wording against the scripts (R25.4), one play with Reduce effects off and one on | Not done yet. Kiro does it on the preview Gemini hands over after merge |
| Note content: optional tasks skipped, R7.3 phone decision, UI keys without script wording | In the PR #34 body ("Handoff notes"). The body's Head and CI lines are stale |

Skipped optional tasks, still unticked: 9.14, 9.15, 9.16, 10.4, 12.8.

## Open defects and LOW findings worth keeping

Open defects:

- `walkTo(OBJ_02)` on CI software WebGL. Fixed on the branch and green on `5b7a450`. The reproduction steps are in run-state.md, kept until IR/13 merges.
- `src/ui/overlays/phone/Thread2.tsx:111` puts `data-testid="officer-account-line"` inside content that `ImageMagnifier` draws twice, so the ID is duplicated while the lens shows. This is pre-existing; it goes to the owner of `Thread2.tsx`. PR #36 also edits this file.
- `src/ui/magnifier/ImageMagnifier.tsx:67`: the M key toggles the magnifier under the Pause_Menu because the handler does not read `inputGate`. Found in the PR #32 gate. Display-only, no Engine Action. It goes to the magnifier's owning task.

LOW findings from the 12.4 to 12.6 reviews. All are test-only and none is fixed:

- 12.4 (`focus-safety.spec.ts`):
  - The default focus (Back) is never asserted.
  - The check right after Enter cannot fail; the real guard is the check after reopening thread 2.
  - The "later flood message" comments are wrong: both flood messages render together.
  - R19.13 Tab order covers only `close-verify` and `transfer-button`.
- 12.5 (`overlay-lock-matrix.spec.ts`):
  - The probe is taken after the Pause button click, so that click is not checked for a lock request.
  - The lock probe waits only two animation frames.
  - The `pause` probe field is unused.
- 12.6 (`trap-one-click.spec.ts`): the journey does not prove that marking the insignia causes CLUE_07. Add a "no CLUE_07 notice before the photo click" check.
- 12.4, 12.5 and 12.6 commits have no AGENTS.md handoff note. The PR #34 body carries it instead.

Carried from the IR-M2 build gates (PR #31, PR #32), to check at this playtest:

- `src/ui/hud/Hud.tsx:33`: the OBJ_01 close-up (top 7.5rem) can cover the Stage objective on short windows. Check at 1280x720.
- `tests/e2e/m1-path.spec.ts`: the Present scene renders slowly under software WebGL. Review the lighting cost before IR-M3 adds journeys.
- `src/world/flashback/flashbackBlocks.test.ts`: the shelf guard was written for the old shelf position (owner: rewind-and-debrief). Not rechecked here.
- The design pose table still has the old SHELF and OBJ_05 rows. This is listed under "Decisions needed from the owner" in run-state.md.

## Try it

`npm run build && npm run preview`, open http://localhost:4173. Play all five Object_Screens, the PIN, TRAP_01 and the Pause_Menu in VI and EN, once with Reduce effects off and once on. To run the journeys: `npm run build && npm run test:e2e` (add `--headed` to watch).
