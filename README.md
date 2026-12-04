# The Torn Passbook (Đêm Xé Sổ)

> **Investigate the aftermath at 23:40. Rewind to 23:15. Sit in the victim's chair at the very same desk.**

**Live Demo:** [https://kiroween-chi.vercel.app](https://kiroween-chi.vercel.app)  
**Platform:** Desktop web browser (keyboard + mouse) · **Run Time:** 6–10 minutes · **Languages:** English & Vietnamese (`EN` / `VI`) · **Account Required:** None

---

## The 23:40 vs. 23:15 Dual-Desk Concept

Recognizing online fraud from a checklist is easy when you are calm. Recognizing it when trust, isolation, shame, and panic close in is another matter entirely.

**The Torn Passbook** is a first-person 3D psychological mystery and media-literacy game built around **one Vietnamese apartment room experienced twice at the same desk** (Kiroween 2026 — **Costume Contest**):

1. **23:40 — The Detective's Desk (ACT 1 & ACT 2):** Ms. Lan has already torn up her 300-million-VND savings passbook and run out into the rain. You walk the dim aftermath room, inspect six interactive evidence points (torn passbook & handwritten notes, wastebasket loan note & discarded police leaflet, family cabinet, laptop with a live domain checker & AI-image magnifier, and a PIN-locked phone with a bot X-Ray & urgency-pressure trap), collect **7 clues**, and link **3 deductions** on the wall pinboard.
2. **23:15 — The Victim's Chair (ACT 3 & ACT 4):** Press **Reconstruct the case** and the room rewinds 25 minutes. The desk is unchanged, yet everything shifts: the passbook is intact, the lamp glows warm before turning cold red as fake profits freeze, and the "capital recovery officer" floods Ms. Lan's phone while her son Minh calls. There is **no forced countdown**—only a deliberate final decision (A, B, or C) followed by its consequence, a `DECODED` debrief scoring **5 media-literacy skills**, verified real-world news references, and a shareable **3-Step Family Rule Card**.

- **Accessibility & Readability First:** Every clue and evidence screen renders as crisp DOM text (`>= 16px`, high contrast) never obscured by visual effects. A **Reduce effects** toggle on the Start Menu and Pause Menu tones down flashing, flicker, glitch, and screen shake without altering story beats or choices.
- **Privacy & Offline Safety:** Pure static frontend (`dist/`). Zero backend servers, zero accounts, zero tracking, and zero runtime network or online AI calls (external official news links on the debrief open only when clicked).
- **Approved Story Scripts:** [English script](docs/story/case-01-dem-xe-so.md) · [Vietnamese script](docs/story/case-01-dem-xe-so.vi.md)

---

## Desktop Controls

Play on a desktop browser at `1280×720` or `1920×1080` with keyboard and mouse. Every 2D overlay can be dismissed by both keyboard and button.

| Input | Action |
| --- | --- |
| `W` `A` `S` `D` | Walk around Ms. Lan's room (ACT 1, while Pointer Lock is active) |
| `Mouse` | Look around in first-person; click the canvas or **Click to continue** to re-lock |
| `E` | Inspect the targeted object when the center label bar is visible |
| `Tab` | Open / close the Collected Clues Notebook (ACT 1) |
| `Q` | Open the Deduction Board (ACT 1 → ACT 2) |
| `H` | Ask the Assistant for a tiered hint (ACT 1 & ACT 2; never lowers debrief ratings) |
| `Esc` or `X` button | Close the active 2D evidence overlay or Deduction Board; open / close Pause during ACT 3 |
| `Pause (II)` button | Switch language (`EN` / `VI`), toggle **Reduce effects**, or restart Case #01 (with confirmation) |

---

## Architecture & Enforced Boundaries

The codebase separates deterministic game logic, validated data, display channels, ACT 3 sequencing, 3D rendering, and 2D overlays into seven areas wired by a single composition root (`src/app`):

```text
src/world ──► src/engine ◄── src/cases ──► src/locales
                  ▲                             ▲
                  └─────────── src/ui ──────────┘

src/interaction  ──► src/engine                   (Interaction_Channel, Presentation_Contract, Pointer Lock)
src/presentation ──► src/engine, src/interaction  (ACT 3 sequencer, controller, single-choice gate)
src/world, src/ui ──► src/interaction, src/presentation

src/app ──► engine, cases, locales, interaction, presentation, world, ui   (composition root; nothing imports src/app)
```

| Module | Responsibility |
| --- | --- |
| `src/engine/` | Pure TypeScript reducer, phase machine, selectors, 5-skill scoring, and `Engine_Store` (single source of run state) |
| `src/cases/` | Zod-validated Case #01 data, cross-reference checks, and locale text-key coverage tests |
| `src/interaction/` | Plain TypeScript `Interaction_Channel`, `Presentation_Contract` (`pauseOpen`, `pressure`, `presentationStep`), and pure `pointerLockReducer` |
| `src/presentation/` | Plain TypeScript ACT 3 flashback sequencer, timing controller, and single-submission choice gate |
| `src/world/` | React Three Fiber / Three.js 3D room, procedural textures, collision/targeting, Present (23:40) & Flashback (23:15) states, and light scares |
| `src/ui/` | HUD, evidence close-ups, laptop & phone mini-apps, Deduction Board, Pause menu, ACT 3 flashback overlays, and ACT 4 Debrief |
| `src/locales/` | Complete bilingual `EN` / `VI` engine and UI dictionaries with key-parity tests |
| `src/app/` | Composition root: validates case data, instantiates the store/channels/audio ports, owns the single native Pointer Lock listener pair, and mounts `world` + `ui` |

### Automated Boundary Enforcement (ESLint + Vitest)

Architecture boundaries are enforced by both static linting and executable tests rather than convention alone:

- **[`eslint.config.js`](eslint.config.js)** blocks React, Three.js, DOM globals, system clocks (`Date.now`, `new Date`, `performance`), randomness (`Math.random`, `crypto`), timers, and Node built-ins inside `src/engine` and `src/presentation`; prevents `src/world` and `src/ui` from importing each other or `src/app`; and bans browser network APIs (`fetch`, `XMLHttpRequest`, `WebSocket`, `EventSource`, `sendBeacon`) across `src/world` and `src/ui`.
- **Vitest boundary test suites** ([`src/engine/boundary.test.ts`](src/engine/boundary.test.ts), [`src/app/boundaries.test.ts`](src/app/boundaries.test.ts), [`src/presentation/boundary.test.ts`](src/presentation/boundary.test.ts), and [`src/interaction/pointerLock.clickSites.test.ts`](src/interaction/pointerLock.clickSites.test.ts)) run ESLint and TypeScript AST checks against synthetic violations—failing CI immediately if a lint rule is loosened or if a native `requestPointerLock` / `exitPointerLock` call leaks outside `src/app`.

---

## How We Built It with Kiro

The full `.kiro/` directory is committed at the repository root and drove every phase from story script to browser verification:

| Kiro Capability | How It Shaped the Project |
| --- | --- |
| **Feature Specs** ([`.kiro/specs/`](.kiro/specs/)) | Three linked specs—[`case-engine`](.kiro/specs/case-engine/), [`investigation-room`](.kiro/specs/investigation-room/), and [`rewind-and-debrief`](.kiro/specs/rewind-and-debrief/)—translate the bilingual script into EARS requirements, interface contracts, invariants, and dependency-ordered tasks with explicit file ownership. |
| **Steering** ([`.kiro/steering/`](.kiro/steering/)) | [`product.md`](.kiro/steering/product.md), [`tech.md`](.kiro/steering/tech.md), [`structure.md`](.kiro/steering/structure.md), and [`visual-direction.md`](.kiro/steering/visual-direction.md) keep narrative scope, module boundaries, commands, and readability rules aligned across sessions. |
| **Property-Based Testing** (`fast-check`) | 38 specified engine properties (`P1–P38` in `src/engine/props/` and `src/cases/props/`) plus world, interaction, and presentation properties verify invariants across randomized action sequences, out-of-order exploration, re-entrant restarts, and pause/resume schedules. |
| **Post-Task Hook** ([`.kiro/hooks/`](.kiro/hooks/case-engine-checks.json)) | `PostTaskExec` automatically runs `npm run typecheck && npm run test && npm run lint` whenever a spec task completes. |
| **Custom Agents** ([`.kiro/agents/`](.kiro/agents/)) | Read-only [`engine-reviewer.md`](.kiro/agents/engine-reviewer.md) checks diffs against acceptance criteria with exact repro steps and player impact; [`kiroween-implementer.md`](.kiro/agents/kiroween-implementer.md) governs scoped worktree execution. |
| **MCP Servers** ([`.kiro/settings/mcp.json`](.kiro/settings/mcp.json)) | Configures `context7` (version-exact library docs via `${env:CONTEXT7_API_KEY}`), `playwright` (real keyboard/mouse browser runs), `chrome-devtools` (viewport, console, and rendering audits), and `sequential-thinking` (cross-spec design analysis). |
| **CI Quality Gates** ([`.github/workflows/ci.yml`](.github/workflows/ci.yml)) | Node 22 `check` job (`typecheck`, `test`, `lint`, `build`) runs alongside 5 sharded headless-Chromium Playwright E2E jobs (`tests/e2e/`). |

Notable catches preserved in repository history:

- **Re-entrant restart & typed phone lock ([PR #11](https://github.com/ntanthedev/kiroween/pull/11), [PR #12](https://github.com/ntanthedev/kiroween/pull/12)):** Independent review caught that the initial P33 harness paused triggers during restart and that the phone-lock action list was untyped; strengthening P33 and typing `PHONE_GATED` caught injected mutations 3/3 times and made lock-list typos compile-time errors.
- **Cross-spec camera & Pointer Lock handoff ([PR #20](https://github.com/ntanthedev/kiroween/pull/20), [PR #47](https://github.com/ntanthedev/kiroween/pull/47)):** Reconciling `investigation-room` and `rewind-and-debrief` before 3D implementation established `Presentation_Contract` and single-owner camera rules at the exact `ACT 2 → ACT 3` rewind frame.
- **Readability & 720p visual verification ([PR #46](https://github.com/ntanthedev/kiroween/pull/46)):** Milestone review and Chromium 1280×720 checks caught `RedBorder` pulse desynchronization under Reduce effects, `Glitch` tint stacking, `Clue_Notice` overlap at 720p, and redundant outer shell geometry.

---

## Local Setup & Commands

**Prerequisites:** Node.js `>=22.13` (22.x LTS) and `npm`.

```sh
git clone https://github.com/ntanthedev/kiroween.git
cd kiroween
npm ci
```

Run the development server:

```sh
npm run dev
```

Or build and preview the production bundle (matches the static deployment):

```sh
npm run build
npm run preview
```

Then open `http://localhost:4173` in a desktop browser.

### Verification Commands

All commands documented in [`.kiro/steering/structure.md`](.kiro/steering/structure.md):

| Command | What It Checks |
| --- | --- |
| `npm run typecheck` | Strict TypeScript type check (`tsc --noEmit`) |
| `npm run test` | Vitest single run across unit, integration, boundary, and `fast-check` property tests (`vitest --run`) |
| `npm run lint` | ESLint across the repository (`eslint .`), including all module import and zero-remote boundaries |
| `npm run build` | Type check followed by Vite production bundle to `dist/` (`tsc --noEmit && vite build`) |
| `npm run test:e2e` | Headless Chromium Playwright journeys against `npm run preview` on port `4173` (run `npm run build` first; install Playwright Chromium once via `npx playwright install chromium`) |

> **MCP note:** `.kiro/settings/mcp.json` reads Context7 credentials from your local environment (`${env:CONTEXT7_API_KEY}`). No API keys are committed to this repository, and none are required to build, test, or play the game.

---

## Assets & Attribution

Full asset provenance is maintained in **[`src/world/assets/CREDITS.md`](src/world/assets/CREDITS.md)**.

- **Procedural 3D room & tracked provenance:** The 3D architecture, period Vietnamese apartment finishes (*Lầu Chú Hỏa*-inspired encaustic cement tile, aged lime-wash plaster, water seepage and exposed brick decals, mahogany desk veneer, weathered colonial door, and family portrait silhouette), and Present (23:40) / Flashback (23:15) props are generated procedurally in TypeScript (`THREE.DataTexture`) and React Three Fiber.
- **Open-source licensing policy:** Zero unattributed external assets are shipped. Any external media, audio, or 2D illustration included in the repository must be CC0 or open-source-compatible and logged with its source and license in [`src/world/assets/CREDITS.md`](src/world/assets/CREDITS.md).

---

## License

Released under the [MIT License](LICENSE).
