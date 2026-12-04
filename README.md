# After Trace

### Case #01: The Torn Passbook (Đêm Xé Sổ)

> **Investigate the aftermath at 23:40. Rewind to 23:15. Sit in the victim's chair at the very same desk.**

**Live Demo:** [https://aftertrace.ntan.fyi](https://aftertrace.ntan.fyi) or [https://kiroween-chi.vercel.app](https://kiroween-chi.vercel.app)  
**Platform:** Desktop web browser (keyboard + mouse) · **Run Time:** 6–10 minutes · **Languages:** English & Vietnamese (`EN` / `VI`) · **Account Required:** None

---

## The 23:40 vs. 23:15 Dual-Desk Concept

Recognizing online fraud from a checklist is easy when you are calm. Recognizing it when trust, isolation, shame, and panic close in is another matter entirely.

**After Trace** (*Case #01: The Torn Passbook / Đêm Xé Sổ*) is a first-person 3D psychological mystery and media-literacy game built around **one Vietnamese apartment room experienced twice at the same desk** (Kiroween 2026 — **Costume Contest**):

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
| `F` | Toggle the investigator's **Flashlight** (`ON` / `OFF`) in the 23:40 room (ACT 1) |
| `M` | Toggle the **Image Magnifier** (`2.5×` lens) on Laptop Tab 2 and Phone Thread 2 |
| `Tab` | Open / close the Collected Clues Notebook (ACT 1) |
| `Q` | Open the Deduction Board (ACT 1 → ACT 2) |
| `H` | Ask the Assistant for a tiered hint (ACT 1 & ACT 2; never lowers debrief ratings) |
| `Esc` or `X` button | Close the active 2D evidence overlay or Deduction Board; open / close Pause during ACT 3 |
| `Pause (II)` button | Switch language (`EN` / `VI`), toggle **Reduce effects**, or restart Case #01 (with confirmation) |

---

## Case #01 Walkthrough (How to Play)

### Quick Start (No Spoilers)

1. Open the [Live Demo](https://kiroween-chi.vercel.app) (or `npm run preview` locally). Choose **English** or **Tiếng Việt** on the Start Menu (default is `VI`; you can switch anytime from **Pause (`II`)** or on the final debrief), then click **Start** → **Case #01 — The Torn Passbook** → **Accept the case & Go to the scene**.
2. In the **23:40 aftermath room**, click the canvas to lock the mouse, walk with `WASD`, and press `E` to inspect the five evidence stations (desk, wastebasket underneath, wooden cabinet, laptop, and smartphone on the side shelf) until you collect **7/7 clues**. Press `Tab` to review your Notebook or `H` for tiered hints at any time (using hints never lowers debrief ratings).
3. Press **`Q`** (or inspect the wall **Pinboard**) to open the **Deduction Board**. Link related clue cards with red string, press **Combine** to form **3 conclusions**, and press **Reconstruct the case**.
4. Experience the **23:15 flashback** (Beats 1–4) from Ms. Lan's chair, choose her final phone action with **no forced countdown**, inspect your **`DECODED`** debrief, and click **`[Download Family Rule Card]`** to save the `1080×1920` PNG.

<details>
<summary><strong>Full Step-by-Step Walkthrough (Spoilers: PIN, 7 Clues, 3 Deductions &amp; Endings)</strong></summary>

#### 1. 23:40 Investigation Room — Collect All 7 Clues (ACT 1)

1. **`OBJ_01` Main desk** *(directly ahead from the door)*: Press `E` to inspect the torn 300M VND savings passbook, Ms. Lan's Oct 10–15 notebook, and the sticky note with **Phone PIN: `2009`** (*20/09, Minh's birthday*) → collects **`CLUE_01` (*Small-win bait*)**.
2. **`OBJ_02` Wastebasket** *(under the desk)*: Press `E` and click **Pick up the note** on the handwritten 20M VND emergency loan note → collects **`CLUE_02` (*Unusual 20-million emergency loan*)**.
   - *Optional for a top rating on **Find the source**:* also click **Unfold the leaflet** to read the crumpled ward police anti-scam leaflet.
3. **`OBJ_03` Wooden cabinet** *(northeast corner)*: Press `E` to examine the photo of Ms. Lan and Minh, roof repair notice, household bills, and the copied note (*"Keep this absolutely confidential from your family"*) → collects **`CLUE_03` (*Isolation & hiding from family*)**.
4. **`OBJ_04` Work desk — Laptop** *(right side of the desk)*: Press `E` to land on Ms. Lan's OS Desktop. You can freely browse the read-only desktop/taskbar apps (**Files**, **Budget**, **Web Chat**, and **Trash**, which holds an unsent draft to Minh) for narrative context, then click the urgent **Web Browser** alert card (`SYSTEM ERROR — ACCOUNT FROZEN`):
   - **Tab 1 (`VN-ProTrade`):** Inspect the fake exchange (`https://vn-protrade-vip99.example/withdraw`) and click **`[Check Domain]`** → reveals an 11-day-old unlicensed offshore domain and collects **`CLUE_04` (*Fake exchange on a newly created domain & the "syntax error" excuse*)**.
   - **Tab 2 (`Financial expert Tran Quang`):** Turn on **`[Image Magnifier]`** (button or press **`M`**) and click **both** AI anomalies on the photo:
     - the **6-finger hand** gripping the right edge of the certificate, and
     - the **distorted gibberish text** on the certificate
     → collects **`CLUE_05` (*AI-generated expert photo*)**.
5. **`OBJ_05` Phone** *(side shelf at the desk's right end)*: Press `E` to view the Lock Screen (`12 missed calls from Minh (Son)`). Enter PIN **`2009`** (click the keypad or type digits) to unlock the **6-app Home Screen** (**Messages**, **Phone**, **SmartBank**, **Photos**, **Notes**, **Settings**) with an urgent top push banner. Optionally browse **Phone** (12 missed calls from Minh), **SmartBank** (`0 VND` balance and the `-300,000,000 VND` transfer), **Photos**, **Notes**, or **Settings**, then open **Messages** (banner, app tile, or dock):
   - **Thread 1 (`REAL-WORLD INVESTMENT VIP CLUB (48 members)`):** Click **`[Account Check / X-Ray]`** → exposes 46/48 week-old AI-avatar shill accounts messaging 3 seconds apart and collects **`CLUE_06` (*Group full of fake shill accounts*)**.
   - **Thread 2 (`Lt. Col. Hung — Department for Recovery of Frozen Capital`):** Opening starts **`TRAP_01`** (urgency message flood, red border, heartbeat, and flashing **`[TRANSFER 20,000,000 VND NOW]`**). Avoid the transfer button and click **`[Close / Verify]`** to stop the trap safely. Then turn on **`[Image Magnifier]` (`M`)** and click all **3 findings** on the ID card photo:
     1. Misplaced / non-regulation **rank insignia** (left shoulder),
     2. Distorted AI **name plate** (`HÙNỮ TRƯỞÑG`),
     3. Personal **receiving account** strip at the bottom (`NGUYEN VAN D***`).
     - *The first finding unlocks **`CLUE_07` (*Double trap: fake money-recovery officer*)**; marking all 3 earns `Good` on **Analyze**.*

#### 2. Pinboard (`Q` or `OBJ_06`) — Link 3 Deductions (ACT 2)

Press **`Q`** (or press `E` at `OBJ_06` **Pinboard** on the left wall). Select each group of cards and press **Combine**:

| Conclusion | Exact Clue Cards |
| --- | --- |
| **`DED_01` — The trust-building show** | `CLUE_01` (*Small-win bait*) + `CLUE_05` (*AI-generated expert photo*) + `CLUE_06` (*Group full of fake shill accounts*) |
| **`DED_02` — The strike on the fear of loss** | `CLUE_03` (*Isolation & hiding from family*) + `CLUE_04` (*Fake exchange on a newly created domain & the "syntax error" excuse*) |
| **`DED_03` — The "Double Trap" finisher** | `CLUE_02` (*Unusual 20-million emergency loan*) + `CLUE_07` (*Double trap: fake money-recovery officer*) |

Once the ordered 3-step **Conclusion chain** unlocks, press **`Reconstruct the case`**.

#### 3. 23:15 Flashback — Beats 1–4 & Final Decision (ACT 3)

After the `23:40 → 23:15` rewind drops you into Ms. Lan's chair (with the intact passbook and rain outside the north window):

- **Beat 1 (`Oct 10`):** Click **`[Confirm]`** on the 2,000,000 VND test deposit (`+2,400,000 VND RECEIVED`), then press **Continue**.
- **Beat 2 (`Oct 12`):** Watch the 10M deposit / 12.5M withdrawal and 4 shill group messages arrive on the vibrating desk phone, then press **Continue**.
- **Beat 3 (`Oct 15`):** Watch the room shift to cold red as the 300M account freezes (`ACCOUNT FROZEN — SYNTAX ERROR`) and Master Quang disappears (`User does not exist`), then press **Continue**.
- **Beat 4 (`23:15` — No Countdown):** "Lt. Col. Hung" demands a 20M verification fee before `00:00` while **Minh (Son)** calls. Choose one action:
  - **`Answer` (*Best Ending*):** Keeps the 20M VND, breaks isolation, saves screenshots of the domain/account/chat, and reports to the ward police with Minh (honestly noting the 300M lost before 23:15 is not promised back).
  - **`Decline` (*Neutral Ending*):** Keeps the 20M VND and turns off the phone, but rejects Minh and misses the golden reporting window.
  - **`Transfer 20,000,000 VND` (*Bad Ending*):** Loses an extra 20M VND immediately (320M total + loan debt), and the impersonator blocks Ms. Lan.

#### 4. `DECODED` Debrief & `1080×1920` Family Rule Card (ACT 4)

- Press **Continue** after the consequence scene to view the **`DECODED`** debrief: 4-step scam timeline, **5 media-literacy skill ratings**, alternative outcomes, and two real-world news articles.
- **How to earn `Good` on all 5 skills:** read the optional ward police leaflet in `OBJ_02` (*Find the source*), mark all 3 officer findings in Phone Thread 2 (*Analyze*), click `[Close / Verify]` without pressing transfer in `TRAP_01` (*Evaluate*), and choose **`Answer`** in Beat 4 (*Act correctly* & *Share responsibly*).
- Click **`[Download Family Rule Card]`** to export the `1080×1920` PNG (`family-rule-card-en.png` or `family-rule-card-vi.png`—switch language right on the debrief screen to export either version).

</details>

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
| **Feature Specs** ([`.kiro/specs/`](.kiro/specs/)) | Four linked specs—[`case-engine`](.kiro/specs/case-engine/), [`investigation-room`](.kiro/specs/investigation-room/), [`rewind-and-debrief`](.kiro/specs/rewind-and-debrief/), and [`case-01-environment-art`](.kiro/specs/case-01-environment-art/)—translate the bilingual script into EARS requirements, interface contracts, invariants, visual pass criteria, and dependency-ordered tasks with explicit file ownership. |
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
