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
- Before installing or using R3F/Drei/Three APIs, check Context7 for the exact version in `package.json`. R3F has its own React version requirements.

## Dependency direction

```text
src/cases ──► src/engine ◄── src/world
                  ▲
               src/ui
```

- `src/engine` is plain TypeScript: no React, Three or DOM imports. It is the single source of run state: phase, collected clues, conclusions, hints, score, final choice.
- `src/world` and `src/ui` dispatch actions and read engine selectors. They do not copy game rules and do not import each other directly.
- Display-only state (hover, animation, camera position) stays in `world`/`ui`.
- The engine receives time through actions and never reads the system clock, so tests of the 12-second and 45-second timers are deterministic.
- Player-facing text lives in `src/locales` (VI, EN). How case data references text keys is decided in the `case-engine` design.
- Which side owns input and Pointer Lock when 2D screens open and close is decided in the `investigation-room` design.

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
