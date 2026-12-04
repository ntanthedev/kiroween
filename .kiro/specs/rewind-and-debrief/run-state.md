# Run state: road to rewind-and-debrief/8

This is the one file that holds shared live state until checkpoint `rewind-and-debrief/8`. Other handoff files link here and do not copy it. Write `unknown` instead of guessing.

- Snapshot: 2026-12-04T03:40Z (UTC). Written by Kiro.
- Who updates it: Kiro, from the SHAs, run URLs and reports that the Gemini Orchestrator and the branch writers hand over.

## Roles

| Role | Does |
|---|---|
| Gemini Orchestrator | The only one who merges PRs, deploys and cleans branches and worktrees. |
| Kiro | Owns the `.kiro` docs. Independent playtest reviewer: plays the preview Gemini hands over and records browser, OS, SHA and evidence. Does not merge. |
| PR #34 fix agent | Only writer of `integration/ir-m2-checkpoint-13` until it writes `Writer released` in its report. |
| Antigravity | Only writer of `agy/art-ui-overhaul` (PR #36). |

## main

- `origin/main`: `e1ec37117d783d1f64cd002f5d742a230b153bc2` ("add story context for agents", 2026-12-04T02:20Z).
- CI on main: run 47250850928, `check` and `e2e` green. https://github.com/ntanthedev/kiroween/actions/runs/47250850928

## Open PRs

### PR #34: investigation-room/13, checkpoint IR-M2

- URL: https://github.com/ntanthedev/kiroween/pull/34 (open, not draft).
- Branch `integration/ir-m2-checkpoint-13`, head `5b7a450e3994c89dfbd81911c9ef95750ee6e77e` on origin, base `main`. `5b7a450` merges `main` `e1ec371`, so the branch is not behind main.
- Commits since the last red head `a3f460e`:
  - `e56cd5a` walkTo walks legs up to 1.0 m as one timed key press.
  - `305dcb4` explicit 30 s timeouts for two slow unit tests.
  - `2cccf7b` CI runs e2e in the Playwright image, 5 shards, next to `check`.
  - `e3514ac` traces on the first retry only.
  - `5b7a450` merge of `main`.
- Last green: `5b7a450`, run 47259284066, https://github.com/ntanthedev/kiroween/actions/runs/47259284066. Both attempts passed in full on the same head: `check` (3044 unit tests) and `e2e` 1/5 to 5/5 (16 journeys, 0 retried, 0 flaky).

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
- Preview: https://kiroween-git-integration-ir-m2-checkpoint-13-ntannnns-projects.vercel.app. This branch alias follows the branch tip. It was last built from `5b7a450` (Vercel deployment `28T3Ex4n1vZ2DHfvR6EaHxf8Qgpe`, Ready 03:27Z) and needs a Vercel login.
- Owner: writer released by the PR #34 fix agent at 2026-12-04T03:41:00Z with status READY on `5b7a450`. Final review of `5b7a450`: APPROVED, no blocking findings. Nobody writes this branch now. Gemini Orchestrator merges and cleans up; Kiro reviews and playtests.
- Stale PR body: it still says Head `09fbcb4` and "CI e2e result not yet known". The writer or Gemini should update it before merge.
- `tasks.md`: PR #34 ticks 12.1 to 12.7, 12 and 13 itself.

### PR #36: art/case-01 room atmosphere and UI overhaul

- URL: https://github.com/ntanthedev/kiroween/pull/36 (draft).
- Branch `agy/art-ui-overhaul`, head `16ac57649709f579ad2b2ea026c0220f4ffadd2f`, PR base `main`. The branch is built on `4ae718c`, one commit behind `main`.
- Commits: `ade667c` (37 foundation files) and `16ac576` (8 wiring files).
- Last green: `16ac576`, run 47254570711, `check` and `e2e` green, https://github.com/ntanthedev/kiroween/actions/runs/47254570711. That run used the CI workflow from before PR #34, with one unsharded e2e job.
- Failing: none seen.
- Preview: https://kiroween-git-agy-art-ui-overhaul-ntannnns-projects.vercel.app (branch alias, last built from `16ac576`, deployment `7yGXGaogy9MjRFfcsFNhmw1tB7aY`, Ready 02:49Z). It needs a Vercel login.
- Owner: Antigravity writes. Writer release time: unknown. The PR integrates only after IR/15.2, IR/15.4 and RD/6.1 have merged, by cherry-picking `ade667c` then `16ac576` (its body has the steps). Gemini Orchestrator integrates it.

### Docs PR: Kiro handoff and visual direction

- Branch `docs/kiro-handoff-visual-direction`, base `main` `e1ec371`.
- Head: the branch tip. Read it with `git rev-parse origin/docs/kiro-handoff-visual-direction`; this file cannot hold its own commit SHA.
- Last green: unknown. Failing: unknown. CI had not run when this was written.
- Preview: unknown (a docs-only change; the game is the same as `main`).
- Owner: Kiro writes `.kiro` docs and keeps the writer role for them. Gemini Orchestrator merges.
- Files: `.kiro/steering/visual-direction.md`, this file, `.kiro/specs/investigation-room/HANDOFF.md`.

## File areas with a writer now

| Branch | Writer | Paths |
|---|---|---|
| `integration/ir-m2-checkpoint-13` | PR #34 fix agent | `tests/e2e/**`, `playwright.config.ts`, `.github/workflows/ci.yml`, `src/engine/boundary.test.ts`, `src/engine/props/p01-clue-collection.test.ts`, `.kiro/specs/investigation-room/tasks.md` (ticks) |
| `agy/art-ui-overhaul` | Antigravity | `src/app/app.css`, `src/ui/theme/**`, `src/ui/effects/{FilmGrain,RedBorder,Vignette}.tsx`, `src/ui/hud/{ClickToContinue,ClueNotice,Hud,LabelBar}.tsx`, `src/ui/overlays/**` (five Object_Screens, Notebook, phone screens), `src/ui/magnifier/ImageMagnifier.tsx`, `src/ui/pause/{PauseMenu,RestartConfirmation}.tsx`, `src/ui/screens/{StartMenu,CaseSelect,CaseBriefing}.tsx`, `src/ui/settings/SettingsControls.tsx`, `src/ui/flashback/{flashback.css,PhoneActionButtons.tsx}`, `src/ui/debrief/debrief.css`, `src/world/art/**`, `src/world/assets/CREDITS.md`, `src/world/flashback/{FlashbackLights,FlashbackProps}.tsx`, `src/world/room/{Room.tsx,roomBlocks.ts}`, `src/world/scares/SceneScares.tsx` |
| `docs/kiro-handoff-visual-direction` | Kiro | `.kiro/steering/visual-direction.md`, `.kiro/specs/rewind-and-debrief/run-state.md`, `.kiro/specs/investigation-room/HANDOFF.md` |

Overlap to watch: PR #36 edits files that later tasks own. These are `Hud.tsx` and `LabelBar.tsx` (IR/15.2), `Room.tsx` (IR/15.4), `FlashbackLights.tsx` (RD/11.1), `FlashbackProps.tsx` (RD/11.3) and `src/world/assets/CREDITS.md` (RD/10.1, RD/13.3). The spec tasks start from `main`, not from PR #36. PR #36 is cherry-picked after them and resolves the overlaps as its body describes.

## Dependencies to RD/8

From the two `tasks.md` files. Done on `main`: RD 1.1 to 1.15, 2.1 to 2.3, 3.1 to 3.3, 4.1 to 4.6 and 5.1 to 5.3. RD/3.1 merged in PR #33, so IR/14.1 waits only on IR/13.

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

Status: red on `a3f460e`, green on `5b7a450` in two full CI attempts. Keep these steps until IR/13 merges.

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

- `.kiro/specs/investigation-room/design.md` lines 472, 483 and 529 put SHELF at `(2.2, 0.4)` on the +X wall, OBJ_05 at `(2.16, 1.05, 0.4)` and the OBJ_05 pose at `(1.5, 1.6, 0.4)`, yaw 90, pitch -40.
  - The code on `main` differs. `src/world/room/layout.ts` line 42 has `SHELF = { x: -0.25, z: -0.95 }` and line 57 has OBJ_05 at `(-0.2, 0.84, -0.95)`, at the Desk's +X end.
  - Task 9.1 made that move so the phone is in the spawn view (R7.3). The pose the code uses is camera `(0.5, 1.6, -0.3)`, yaw 227, pitch -38.5 (PR #34 body, handoff notes).
  - R7.4 ("OBJ_05 on the side shelf") still holds.
  - The owner decides whether the design table follows the code. Kiro does not edit `design.md`.

## tasks.md sync

- PR #34 ticks 12.1 to 12.7, 12 and 13 in `.kiro/specs/investigation-room/tasks.md` itself. Kiro does not tick them.
- For later items, Kiro syncs `tasks.md` from the SHA and the exit checks that the Gemini Orchestrator hands over. It does so only after the PR that ticks the same item has merged, so two branches never write the same lines.

## Next actions, in order

1. PR #34 fix agent: finish its report (READY or WIP, HEAD, CI run, changed files) and write `Writer released`. Update the PR body Head and CI lines.
2. Gemini Orchestrator: review the report and merge PR #34 on the head that has the green run (`5b7a450` unless the head moves). Then send Kiro the merged SHA, the CI run URL and a preview URL for that SHA.
3. Kiro: playtest that preview as a new player with mouse and keyboard. Record browser, OS and SHA, and send the first step that sticks, with a screenshot or trace. Covered at IR/13: five Object_Screens, PIN, TRAP_01, Pause_Menu, VI and EN, Reduce effects on and off (IR `tasks.md` 13 Review).
4. Gemini Orchestrator: merge this docs PR. Clean the stale worktrees `../kiroween-investigation-room-12.1` to `12.7`, `../kiroween-investigation-room-e2e-ci-margin` and `../kiroween-case-engine-cleanup`.
5. IR/14.1 (Integration, foundation). Then IR/15.1 to 15.4, then IR/16.1.
6. RD/6.1, IR/17.1 and IR/17.2. Then RD/7.1, then RD/7.2 to 7.5.
7. PR #36: cherry-pick `ade667c` then `16ac576` as its body says, after IR/15.2, IR/15.4 and RD/6.1 have merged. Run the full e2e suite on the result; every visual change must pass at 1280x720 and 1920x1080 (`.kiro/steering/visual-direction.md`).
8. IR/18, then RD/8. RD/8 playtest: branch C end to end, then A and B, VI and EN, Reduce effects, Pause and Resume (RD `tasks.md` 8 Review).
