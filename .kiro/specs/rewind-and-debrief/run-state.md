# Run state: road to rewind-and-debrief/8

This is the one file that holds shared live state until checkpoint `rewind-and-debrief/8`. Other handoff files link here and do not copy it. Write `unknown` instead of guessing.

- Snapshot: 2026-12-04T04:00Z (UTC). Written by Kiro.
- Who updates it: Kiro, from the SHAs, run URLs and reports that the Gemini Orchestrator and the branch writers hand over.

## Roles

| Role | Does |
|---|---|
| Gemini Orchestrator | The only one who merges PRs, deploys and cleans branches and worktrees. |
| Kiro | Owns the `.kiro` docs. Independent playtest reviewer: plays the preview Gemini hands over and records browser, OS, SHA and evidence. Does not merge. |
| PR #34 fix agent | Released `integration/ir-m2-checkpoint-13` at 2026-12-04T03:41:00Z. Nobody writes that branch now. |
| Gemini Orchestrator (tasks) | Runs IR/14.1 and IR/15.4 in parallel, then IR/15.1 to 15.3, IR/16.1, IR/17.1, IR/17.2 and RD/6.1. Writer of the paths those tasks own (see "File areas with a writer now"). |
| Antigravity | Only writer of `agy/art-ui-overhaul` (PR #36). |

## main

- `origin/main`: `e85547ce109f37f368c996a5f932c0e1ed957c54` (`e85547c`), the merge of PR #37 (docs). Vercel deployment: https://vercel.com/ntannnns-projects/kiroween/HeTTjTyC99Uz9b53z5NZoSbc5nH1
- Before it: PR #34 merged into `main` at `8a40398cd73890f451f863400aa146d5700339e5` (`8a40398`).
  - CI on `8a40398`: https://github.com/ntanthedev/kiroween/actions/runs/47261795489 (result: unknown here, open the link).
  - Vercel deployment on `8a40398`: https://vercel.com/ntannnns-projects/kiroween/5BQUAMRqTTJvUu5cnWmJVhxqv9RF
  - Production alias: https://kiroween-chi.vercel.app
- CI on `e85547c`: unknown.
- Older: `e1ec371` had CI run 47250850928 green. https://github.com/ntanthedev/kiroween/actions/runs/47250850928
## Merged and open PRs

### PR #34: investigation-room/13, checkpoint IR-M2 (merged)

- URL: https://github.com/ntanthedev/kiroween/pull/34. Merged into `main` at `8a40398` by the Gemini Orchestrator.
- Branch `integration/ir-m2-checkpoint-13` stays at `5b7a450e3994c89dfbd81911c9ef95750ee6e77e` on origin until QA ends. Gemini Orchestrator deletes it, not Kiro. `5b7a450` merges `main` `e1ec371`.
- Commits since the last red head `a3f460e`:
  - `e56cd5a` walkTo walks legs up to 1.0 m as one timed key press.
  - `305dcb4` explicit 30 s timeouts for two slow unit tests.
  - `2cccf7b` CI runs e2e in the Playwright image, 5 shards, next to `check`.
  - `e3514ac` traces on the first retry only.
  - `5b7a450` merge of `main`.
- Last green on the branch: `5b7a450`, run 47259284066, https://github.com/ntanthedev/kiroween/actions/runs/47259284066. Both attempts passed in full on the same head: `check` (3044 unit tests) and `e2e` 1/5 to 5/5 (16 journeys, 0 retried, 0 flaky).

  | Job | Attempt 1 | Attempt 2 |
  |---|---|---|
  | Run wall clock | 4 min 23 s | 4 min 24 s |
  | check | 2 min 15 s | 2 min 36 s |
  | e2e 1/5 | 3 min 31 s | 3 min 36 s |
  | e2e 2/5 | 4 min 16 s | 3 min 28 s |
  | e2e 3/5 | 4 min 19 s | 4 min 23 s |
  | e2e 4/5 | 3 min 19 s | 3 min 35 s |
  | e2e 5/5 | 2 min 30 s | 2 min 38 s |

  These are full CI runs. Targeted local runs by the fix agent, kept apart: on `e56cd5a` a throttled SwiftShader repro of OBJ_01 then OBJ_02 failed before the fix (CPU throttling x1 and x8) and passed after it (x1, x8, x12); on `5b7a450` navigation x2, overlay-lock-matrix 165 x2 and readability 343 passed under SwiftShader with `--fully-parallel --workers=1` (5 passed, 7.7 min). Local on `5b7a450`: typecheck, lint, build exit 0; `npm run test` 156 files, 3044 tests passed; `npm run test:e2e` 16 passed (hardware GPU).
- Last failing: `a3f460e`, run 47246229409, job e2e (2/3), 17 min 16 s, https://github.com/ntanthedev/kiroween/actions/runs/47246229409/job/144751504146. It failed with `walkTo(OBJ_02): the Label_Bar never named it` in `tests/e2e/overlay-lock-matrix.spec.ts:165` and `tests/e2e/readability.spec.ts:343`. On the same run `check`, e2e 1/3 (6 min 18 s) and e2e 3/3 (3 min 1 s) were green. Not seen on `5b7a450`.
- Preview of the branch: https://kiroween-git-integration-ir-m2-checkpoint-13-ntannnns-projects.vercel.app (branch alias, built from `5b7a450`, Vercel deployment `28T3Ex4n1vZ2DHfvR6EaHxf8Qgpe`, Ready 03:27Z, needs a Vercel login). Playtest the preview Gemini Orchestrator hands over, not this alias.
- Owner: writer released by the PR #34 fix agent at 2026-12-04T03:41:00Z with status READY on `5b7a450`. Final review of `5b7a450`: APPROVED, no blocking findings.
- `tasks.md`: the PR ticks 12.1 to 12.7, 12 and 13 itself.
- Stale PR body: it still said Head `09fbcb4` and "CI e2e result not yet known". Moot after the merge.

### PR #37: Kiro handoff and visual direction (docs, merged)

- URL: https://github.com/ntanthedev/kiroween/pull/37. Branch `docs/kiro-handoff-visual-direction`, head `6dc6afe32769682e793a9b221b2564e39ddff447`, 4 of 4 checks green. Merged into `main` at `e85547c` by the Gemini Orchestrator.
- Vercel deployment on `e85547c`: https://vercel.com/ntannnns-projects/kiroween/HeTTjTyC99Uz9b53z5NZoSbc5nH1
- Files: `.kiro/steering/visual-direction.md`, this file, `.kiro/specs/investigation-room/HANDOFF.md`.

### Docs PR: investigation-room design aligned with the code (draft)

- Branch `docs/design-obj05-shelf`, base `main` `e85547c`. Draft PR to `main`; Gemini Orchestrator merges.
- Head: the branch tip. Read it with `git rev-parse origin/docs/design-obj05-shelf`; this file cannot hold its own commit SHA.
- Files: `.kiro/specs/investigation-room/design.md` (SHELF, OBJ_05 anchor, OBJ_05 pose row, R7.3 scope note) and this file.
- Last green: unknown. Failing: unknown. CI had not run when this was written. Preview: unknown (docs only; the game is the same as `main`).
- Owner: Kiro writes.
### PR #36: art/case-01 room atmosphere and UI overhaul

- URL: https://github.com/ntanthedev/kiroween/pull/36 (draft).
- Branch `agy/art-ui-overhaul`, head `16ac57649709f579ad2b2ea026c0220f4ffadd2f`, PR base `main`. The branch is built on `4ae718c`. How far behind `main` it is now: unknown.
- Commits: `ade667c` (37 foundation files) and `16ac576` (8 wiring files).
- Last green: `16ac576`, run 47254570711, `check` and `e2e` green, https://github.com/ntanthedev/kiroween/actions/runs/47254570711. That run used the CI workflow from before PR #34, with one unsharded e2e job.
- Failing: none seen.
- Preview: https://kiroween-git-agy-art-ui-overhaul-ntannnns-projects.vercel.app (branch alias, last built from `16ac576`, deployment `7yGXGaogy9MjRFfcsFNhmw1tB7aY`, Ready 02:49Z). It needs a Vercel login.
- Owner: Antigravity writes. Writer release time: unknown. The PR integrates only after IR/15.2, IR/15.4 and RD/6.1 have merged. Gemini Orchestrator cherry-picks `ade667c` then `16ac576` into the integration build (its body has the steps).

## File areas with a writer now

| Branch | Writer | Paths |
|---|---|---|
| `integration/ir-m2-checkpoint-13` | none (released 2026-12-04T03:41:00Z) | none; the branch stays at `5b7a450` until QA ends |
| `agy/art-ui-overhaul` | Antigravity | `src/app/app.css`, `src/ui/theme/**`, `src/ui/effects/{FilmGrain,RedBorder,Vignette}.tsx`, `src/ui/hud/{ClickToContinue,ClueNotice,Hud,LabelBar}.tsx`, `src/ui/overlays/**` (five Object_Screens, Notebook, phone screens), `src/ui/magnifier/ImageMagnifier.tsx`, `src/ui/pause/{PauseMenu,RestartConfirmation}.tsx`, `src/ui/screens/{StartMenu,CaseSelect,CaseBriefing}.tsx`, `src/ui/settings/SettingsControls.tsx`, `src/ui/flashback/{flashback.css,PhoneActionButtons.tsx}`, `src/ui/debrief/debrief.css`, `src/world/art/**`, `src/world/assets/CREDITS.md`, `src/world/flashback/{FlashbackLights,FlashbackProps}.tsx`, `src/world/room/{Room.tsx,roomBlocks.ts}`, `src/world/scares/SceneScares.tsx` |
| `docs/design-obj05-shelf` | Kiro | `.kiro/specs/investigation-room/design.md`, `.kiro/specs/rewind-and-debrief/run-state.md` |
| IR/14.1 (`task/investigation-room-14.1`) | Gemini Orchestrator | `src/locales/ui.vi.ts`, `src/locales/ui.en.ts`, `src/ui/uiKeys.ts`, `src/ui/locale.test.ts`, `src/locales/desk-zones.test.ts` |
| IR/15.4 (`task/investigation-room-15.4`) | Gemini Orchestrator | `src/world/room/layout.ts`, `src/world/room/layout.test.ts`, `src/world/room/Room.tsx`, `src/world/PlayerRig.tsx` |
| IR/15.1 | Gemini Orchestrator | `src/ui/overlays/DeductionBoard.tsx`, `src/ui/overlays/DeductionBoard.test.tsx`, `src/interaction/pointerLock.clickSites.test.ts` |
| IR/15.2 | Gemini Orchestrator | `src/ui/hud/HintPanel.tsx`, `src/ui/hud/Hud.tsx`, `src/ui/hud/LabelBar.tsx`, `src/ui/hud/Hud.test.tsx` |
| IR/15.3 | Gemini Orchestrator | `src/ui/useRoomKeys.ts`, `src/ui/useRoomKeys.test.tsx` |
| IR/16.1 | Gemini Orchestrator | `src/app/App.tsx`, `src/app/App.test.tsx`, `src/app/handoff.test.tsx`; and `src/locales/ui.vi.ts`, `src/locales/ui.en.ts`, `src/ui/uiKeys.ts`, `src/ui/locale.test.ts` only for keys a wave-14 task reported missing |
| IR/17.1 | Gemini Orchestrator | `tests/e2e/helpers/journey.ts`, `tests/e2e/full-investigation.spec.ts` |
| IR/17.2 | Gemini Orchestrator | `tests/e2e/overlay-lock-matrix.spec.ts` |
| RD/6.1 | Gemini Orchestrator | `src/app/presentation.ts`, `src/app/presentation.test.ts`, `src/app/compose.ts`, `src/app/compose.test.ts`, `src/app/App.tsx`, `src/app/rewindDebrief.integration.test.tsx` |

The Gemini Orchestrator rows list the `Owns` of each task in the two `tasks.md` files. Which of those tasks has started and on which branch: unknown, except 14.1 and 15.4, which run in parallel on the branches named above. Their heads: unknown. IR/16.1 and RD/6.1 both own `src/app/App.tsx`; they run one after the other (RD/6.1 needs IR/16.1).
Overlap to watch: PR #36 edits files that later tasks own. These are `Hud.tsx` and `LabelBar.tsx` (IR/15.2), `Room.tsx` (IR/15.4), `FlashbackLights.tsx` (RD/11.1), `FlashbackProps.tsx` (RD/11.3) and `src/world/assets/CREDITS.md` (RD/10.1, RD/13.3). The spec tasks start from `main`, not from PR #36. PR #36 is cherry-picked after them and resolves the overlaps as its body describes.

## Dependencies to RD/8

From the two `tasks.md` files. Done on `main`: RD 1.1 to 1.15, 2.1 to 2.3, 3.1 to 3.3, 4.1 to 4.6 and 5.1 to 5.3, and IR/13 (PR #34, `8a40398`). RD/3.1 merged in PR #33, so IR/14.1 had only IR/13 to wait for.

| Task | Needs |
|---|---|
| IR/13 (PR #34) | 7.1, 8.1, 9.1 to 9.13, 10.1 to 10.3, 11.1, 12.1 to 12.7, case-engine/23 |
| IR/14.1 | IR/13 and RD/3.1 |
| IR/15.1, 15.2, 15.3 | IR/14.1 |
| IR/15.4 | IR/13 |
| IR/16.1 | IR/15.1 to 15.4 |
| IR/17.1, 17.2 | IR/16.1 |
| IR/18 (checkpoint IR-M3) | IR/14.1, 15.1 to 15.4, 16.1, 17.1, 17.2 |
| RD/6.1 | IR/16.1, RD/1.7, 2.2, 2.3, 4.5, 5.3 |
| RD/7.1 | RD/6.1, IR/17.1, IR/9.13, IR/2.6 |
| RD/7.2 to 7.5 | RD/7.1 |
| RD/8 (batch end) | RD 1.1 to 1.15, 2.1 to 2.3, 3.1 to 3.3, 4.1 to 4.6, 5.1 to 5.3, 6.1, 7.1 to 7.5, IR/18 |
| PR #36 | IR/15.2, IR/15.4, RD/6.1 (from its body) |

Order: IR/13, then IR/14.1 alone (IR wave 13), then IR/15.1 to 15.4 together (IR wave 14; 15.4 needs only IR/13), then IR/16.1. After 16.1, IR/17.x and RD/6.1 can run (RD/6.1 is the only `src/app` writer of its wave). Then RD/7.1, then RD/7.2 to 7.5, IR/18 and RD/8.

RD 9 to 14 are RD-M2. Every RD-M2 task starts from a base that contains RD/8 (RD `tasks.md`, RD-M2 intro and Notes), so none of them is on the road to RD/8.

## Reproducing the open failure: walkTo(OBJ_02) on CI software WebGL

Status: red on `a3f460e`, green on `5b7a450` in two full CI attempts. IR/13 merged at `8a40398`. Keep these steps until QA ends.

- What the spec asks:
  - IR `tasks.md` 12.1, Work: `walkTo` walks to the pose in that point's row of the design pose table until the Label_Bar names the point.
  - IR `design.md` pose table, OBJ_02 row: `(-1.1, 1.6, 0.30)`, yaw 180, pitch about -55, under the "Room blockout (numbers, DD-15)" section.
  - IR R10.4 and R27.1: real keyboard and mouse only. Assertions stay as they are.
- What went wrong, from the trace (commit `e56cd5a` message): on CI each Playwright call takes 0.5 to 1 s. A key hold that stops on the Camera marker ends about 1.4 m late. From the Desk stop at z -0.25 the player then alternates between z -0.25 and z 1.15, and never stands in the window of about 0.7 m (z 0.05 to 0.75) from which OBJ_02 can be aimed.
- Reproduce on CI. Push to the PR branch, or rerun on an exact head:

  ```sh
  gh run rerun <run-id>
  gh run view <run-id> --json attempt,jobs
  ```

  Traces are in the `playwright-report-<shard>` artifacts, recorded on the first retry.
- Reproduce locally on the head under test:

  ```sh
  git worktree add ../kiroween-repro-<sha> <sha>
  cd ../kiroween-repro-<sha>
  npm ci
  npm run build
  npx playwright test tests/e2e/overlay-lock-matrix.spec.ts tests/e2e/readability.spec.ts tests/e2e/navigation.spec.ts --project=chromium-headless --workers=1
  ```

  A local GPU is fast enough to hide the bug. The fix agent reproduced it with a local SwiftShader Playwright config and CPU throttling at x8 and x12, visiting OBJ_01 then OBJ_02. That config is not committed, so its exact contents are unknown here.

## Decisions needed from the owner

None open.

Resolved 2026-12-04: owner kept the code position of SHELF and OBJ_05 (`src/world/room/layout.ts`: SHELF `(-0.25, -0.95)`, OBJ_05 `(-0.2, 0.84, -0.95)`, at the Desk's +X end); design.md aligned in branch docs/design-obj05-shelf. R7.3 and R7.4 ("OBJ_05 on the side shelf") are unchanged.
## tasks.md sync

- PR #34 ticks 12.1 to 12.7, 12 and 13 in `.kiro/specs/investigation-room/tasks.md` itself. Kiro does not tick them.
- For later items, Kiro syncs `tasks.md` from the SHA and the exit checks that the Gemini Orchestrator hands over. It does so only after the PR that ticks the same item has merged, so two branches never write the same lines.

## Next actions, in order

1. Gemini Orchestrator: merge the docs PR from `docs/design-obj05-shelf`. After QA ends, delete `integration/ir-m2-checkpoint-13` and clean the stale worktrees `../kiroween-investigation-room-12.1` to `12.7`, `../kiroween-investigation-room-e2e-ci-margin` and `../kiroween-case-engine-cleanup`.
2. Gemini Orchestrator: run IR/14.1 and IR/15.4 in parallel. Then IR/15.1 to 15.3, then IR/16.1, then IR/17.1, IR/17.2 and RD/6.1.
3. Gemini Orchestrator: cherry-pick PR #36 (`ade667c` then `16ac576`) into the integration build. Run the full e2e suite on the result; every visual change must pass at 1280x720 and 1920x1080 (`.kiro/steering/visual-direction.md`).
4. Gemini Orchestrator: send Kiro a preview URL, the SHA and a table of task and exit check.
5. Kiro: sync `tasks.md` from that table, only for items whose ticking PR has merged. Then play the preview as a new player with mouse and keyboard. Record browser, OS and SHA, and send the first step that sticks, with a screenshot or trace. Order: branch C, then A and B, VI and EN, Beat 4 focus, Reduce effects, Pause and Resume, 720p and 1080p.
6. RD/7.1, then RD/7.2 to 7.5.
7. IR/18, then RD/8. RD/8 playtest: branch C end to end, then A and B, VI and EN, Reduce effects, Pause and Resume (RD `tasks.md` 8 Review).