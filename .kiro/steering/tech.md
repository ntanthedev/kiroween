---
inclusion: always
---

# Tech

Scope and behavior: see `product.md` and [`docs/story/case-01-dem-xe-so.md`](../../docs/story/case-01-dem-xe-so.md).

## Stack

- Vite + React + TypeScript, Node 22.
- Three.js via React Three Fiber. Use Drei only when a helper replaces hand-written camera/control code.
- Zod validates case data. Vitest + fast-check for the engine. Playwright for browser journeys.
- Static build to `dist/`. No backend, no network calls at play time (except opening news links in a new tab), no online AI.
- Before installing or using R3F/Drei/Three APIs, check Context7 for the exact version in `package.json`. The Claude Code survey found R3F 9 needs React 19 below 19.4 and three 0.156 or later; re-check at install time.
- First milestone: a block-built room with a door, desk, chair and notebook. Collision uses only the room bounds and the desk's bounding box. Add a physics library or an asset pack only when a concrete need appears.

## Dependency direction

```text
src/world ──► src/engine ◄── src/cases ──► src/locales
                  ▲                             ▲
                  └─────────── src/ui ──────────┘

src/interaction  ──► engine                (display-only channel, Presentation_Contract)
src/presentation ──► engine, interaction   (ACT3 timing; owned by rewind-and-debrief)
src/world, src/ui ──► interaction, presentation

src/app ──► engine, cases, locales, interaction, presentation, world, ui   (composition root; nothing imports src/app)

A ──► B means A imports B.
```

- `src/engine` is plain TypeScript: no React, Three or DOM imports, and it imports neither `src/cases` nor `src/locales`. It is the single source of run state: phase, collected clues, conclusions, hints, score, final choice. It also defines the shared types and the `Engine_Store`.
- `src/cases` imports `src/engine` types and `src/locales` (to check text-key coverage); the validated case data reaches the engine as a plain value through `createEngine`.
- `src/world` and `src/ui` dispatch actions and read engine selectors through one shared `Engine_Store` created by the composition root (`src/app`). They do not copy game rules and do not import each other directly.
- `src/interaction` is plain TypeScript that imports only `src/engine`. It holds the one Interaction_Channel the composition root creates: target, open Overlay, Pointer Lock state, transition flag, and the one Presentation_Contract (`pauseOpen`, `pressure`, `presentationStep`). `src/presentation` (`rewind-and-debrief`) is plain TypeScript that imports only `src/engine` and `src/interaction`; it holds the ACT3 sequencer and controller and keeps elapsed presentation time to itself. Neither holds gameplay state.
- Display-only state (hover, animation, camera position) stays in `world`/`ui`.
- `world` owns which object the player is looking at. `engine` owns which clues have been collected.
- If a rule ever depends on elapsed time, the engine receives time through actions and never reads the system clock, so tests stay deterministic.
- Player-facing text lives in `src/locales` (VI, EN), plain data imported by `src/cases`, `src/ui` and `src/app` but never by the engine. How case data references text keys is decided in the `case-engine` design. Engine text keys live in `vi.ts`/`en.ts`, whose key sets are locked by a test; UI text keys live in `ui.vi.ts`/`ui.en.ts` and are read through one `t()` helper.
- Player-facing Pointer Lock behavior when 2D screens open and close is in script section 3; the `investigation-room` design details it. The design uses a hand-written pure reducer in `src/interaction` and one native listener pair in `src/app` instead of Drei's `PointerLockControls`, which binds click-to-lock to the whole document by default.

## Assets

Build the room from simple blocks first. External assets must be CC0 or licensed for a public open-source repo; record the URL and license when adding one.

## Workspace MCP servers

Configured in `.kiro/settings/mcp.json`. Never commit tokens.

| Server | Use for |
|---|---|
| `context7` | Version-specific library docs. Needs the `CONTEXT7_API_KEY` environment variable |
| `playwright` | Playing through the browser, canvas screenshots, turning runs into E2E tests |
| `chrome-devtools` | Console, asset requests, performance traces |
| `sequential-thinking` | Step-by-step reasoning for hard design questions |
