---
inclusion: always
---

# Structure

## Current

| Path | Contents |
|---|---|
| `docs/story/case-01-dem-xe-so.md` | Approved script (English), source of plot and dialogue |
| `docs/story/case-01-dem-xe-so.vi.md` | Vietnamese original of the script, source of VI in-game text |
| `.kiro/steering/` | `product.md`, `tech.md`, this file |
| `.kiro/settings/mcp.json` | Workspace MCP servers |
| `AGENTS.md` | How agents find specs, take tasks, hand off |
| `KIROWEEN_PLAYBOOK.md` | Notes for the human operator. Not a spec |

## Target, created as tasks need it

Do not create empty folders ahead of time.

```text
.kiro/specs/case-engine/          requirements.md, design.md, tasks.md
.kiro/specs/investigation-room/
.kiro/specs/rewind-and-debrief/
src/main.tsx     Vite entry: mounts src/app
src/app/         composition root: validates the case, creates the engine + store, renders world/ui (nothing imports src/app)
src/engine/      state, actions, selectors, phase transitions, scoring, the shared Engine_Store
src/cases/       case data with schema
src/interaction/ plain TS: Interaction_Channel, Presentation_Contract, Pointer Lock reducer
src/presentation/ plain TS: ACT3 sequencer, controller, choice gate (rewind-and-debrief)
src/world/       3D room, camera, lighting, interaction points, two room states
src/ui/          HUD, laptop, phone, deduction board, flashback, debrief
src/locales/     VI, EN: engine text (vi.ts, en.ts), UI text (ui.vi.ts, ui.en.ts)
tests/e2e/       Playwright, opens the game as a player
```

## Script section → code area

| Section | Area |
|---|---|
| 2 State flow | `engine` |
| 3 HUD, controls | `world` (movement, object targeting), `ui` (HUD) |
| 4 Briefing | `ui` |
| 5 Two-state room | `world` |
| 6 Objects, clues | `cases` (data), `world` (objects), `ui` (laptop, phone) |
| 7 Deduction, assistant | `engine` (rules), `ui` (board) |
| 8 Light scares | `world`, `ui`, triggered by engine events |
| 9 Flashback, choices | `engine` (rewind trigger, single recorded choice), `world`, `ui` |
| 10 Debrief | `engine` (score), `ui` (summary screen, PNG card) |
| 11 Sample schema | `cases`, `engine` |

## Commands

The scripts were added to `package.json` by `case-engine/1.1`. Only list commands that have run successfully.

| Command | Checks |
|---|---|
| `npm run typecheck` | TypeScript strict type check (`tsc --noEmit`) |
| `npm run test` | Vitest single run (`vitest --run`) |
| `npm run lint` | ESLint over the repo (`eslint .`), including the import boundaries of `src/engine`, `src/world`, `src/ui`, `src/interaction` and `src/presentation` |
| `npm run build` | Type check, then the Vite production build to `dist/` (`tsc --noEmit && vite build`) |
| `npm run test:e2e` | Playwright journeys in Chromium (headless) against `npm run preview` on port 4173; run `npm run build` first |
