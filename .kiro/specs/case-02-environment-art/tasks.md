# Implementation Plan: `case-02-environment-art`

## Overview

This plan delivers the procedural 3D environment art, 18-texture Mulberry32 PBR library, bespoke curved/articulated R3F furniture and evidence props, 5 narrative/forensic vector SVG illustrations, and headless 20-shot + WebGL `perfProbe` verification suite defined in `requirements.md` and `design.md` for **"Case #02: The Other End"** (*Hồ sơ #02 — Đầu dây bên kia*).

Work is organized into four milestones (`C2A-M1` through `C2A-M4`), ordered so pure textures, curve math, and vector SVGs land and pass unit/property tests in Wave 0 before any 3D R3F assembly or cross-spec wiring begins:

- **`C2A-M1` — Procedural PBR Palette, Pure Art Math & Vector SVG Foundations (Tasks `1.1`–`1.6`):** Zero dependencies on unfinished UI/world scenes; runs completely in parallel in Wave 0.
- **`C2A-M2` — 1920s Ohio Craftsman Architecture, Storm Bay Alcove & Parametric 3D Props (Tasks `2.1`–`2.4`):** Builds all 11 R3F architectural/prop modules under `src/world/case02/art/` and proves `noRaycast`, walk-strip clearance, light budget, and triangle ceilings in Node.
- **`C2A-M3` — Cross-Spec Scene/Scare Wiring, 2D Overlay SVG Integration & `CREDITS.md` Ledger (Tasks `3.1`–`3.3`):** Connects `20:45` + `19:12` 3D art (`J-C2-1`–`J-C2-4`), mounts the 5 SVGs into Case #02 overlays (`J-C2-6`), and appends provenance to `src/world/assets/CREDITS.md` (`J-C2-7`).
- **`C2A-M4` — Headless 20-Shot `virtualPointerLock.ts` Suite, WebGL `perfProbe` & Full Round QA (Tasks `4.1`–`4.2`):** Captures `C2-S01`..`C2-S20` at `1280 × 720` and `1920 × 1080` without OS cursor lock, enforces WebGL frame budgets, and publishes `.kiro/specs/case-02-environment-art/capture-log.md`.

---

## Conventions for Every Task

- **Base.** `Base: 701ab88` plus the merged Case #02 specifications commit and every task listed in **Depends on**.
- **Branch and worktree (`AGENTS.md`).** Create an isolated branch and worktree from `<BASE>`:
  ```sh
  git worktree add -b task/case-02-environment-art-<id> ../kiroween-case-02-environment-art-<id> <BASE>
  ```
  Run `npm ci` (on Windows PowerShell where `.ps1` shims are restricted, invoke `npm.cmd` and `npx.cmd`, e.g. `npm.cmd run typecheck`, `npm.cmd run test`, `npm.cmd run lint`, `npm.cmd run build`). Only one agent writes to a branch at a time.
- **Strict File Ownership & Case #01 Non-Interference (`R1.1`, `J-C2-8`).** Edit **only** the paths listed in **Owns**. Never edit any Case #01 file (`src/world/room/**`, `src/world/art/**`, `src/world/flashback/**`, `src/ui/overlays/**`, `src/ui/hud/**`, `src/ui/screens/**`, `src/ui/pause/**`, `src/engine/*.ts`, `src/cases/case-01.ts`, `src/locales/{vi,en,ui.vi,ui.en}.ts`, or `.kiro/specs/{case-engine,investigation-room,rewind-and-debrief,case-01-environment-art}/**`). If an unowned shared file requires an interface adjustment, stop and post a minimal blocking example to the owning spec.
- **Selector-Only & Layer Boundaries (`R1.3`, `Property 8`).** Every file under `src/world/case02/**` and `src/ui/case02/art/**` must pass `src/ui/selectors-only.test.ts` (zero `.run` or `['run']` property accesses; zero direct property accesses on `getState()` or `useEngineState()`) and `eslint.config.js` (`worldBoundary`, `uiBoundary`, `noRemoteBoundary`).
- **Strictly Headless Zero-OS-Mouse-Lock Protocol (`R12.2`, `D-5`).** All Playwright commands in `C2A-M4` MUST run on `--project=chromium-headless` using `tests/e2e/helpers/virtualPointerLock.ts` (`installVirtualPointerLock(page)`). NEVER pass `--headed`, NEVER set `headless: false`, and NEVER call `waitForTimeout` anywhere under `tests/e2e/case02-art/**`.
- **Property Tests.** Use `@fast-check/vitest` (`fc.assert`, `numRuns >= 100`), tagged at top of test with `// Feature: case-02-environment-art, Property N: <title>`.
- **Green Gate.** Before handing off any task, all four repository checks in `.kiro/steering/structure.md` must exit `0`:
  - `npm run typecheck`
  - `npm run test`
  - `npm run lint`
  - `npm run build`
- **Handoff Note (`AGENTS.md`).** Small commits formatted `case-02-environment-art/<id>: <behavior>`, with the final commit carrying:
  ```text
  Task: case-02-environment-art/<id>   Base: <sha>   Head: <sha>
  Files: <changed files, all inside Owns>
  Commands: <command> -> <actual result>
  Try it: <steps to verify>
  Open: <one remaining risk or question>
  ```

---

## Tasks

### `C2A-M1` — Procedural PBR Palette, Pure Art Math & Vector SVG Foundations

- [ ] 1. Build the deterministic 18-texture PBR library, pure parametric math, and 5 vector SVG illustrations
  - Parallel: `1.1`, `1.3`, and `1.5` own completely disjoint paths and run simultaneously in Wave 0; `1.2` follows `1.1`, `1.4` follows `1.3`, and `1.6` follows `1.5`.

  - [ ] 1.1 Synthesize the 18-texture Mulberry32 `THREE.DataTexture` PBR & screen library
    - ID: `case-02-environment-art/1.1`
    - Covers: `R4.1`–`R4.5`, `R7.2`, `R7.4`, `R7.5`, `R7.6`; design §1.1 (`T-01`–`T-18`), §1.2, `DD-1`
    - Depends on: none
    - Owns: `src/world/case02/case02Textures.ts`
    - Work:
      - Implement `createCase02Prng` (32-bit Mulberry32), tileable value/fBm noise helpers, `withCase02Repeat`, and module-private singleton `CACHE`.
      - Implement all 18 canonical `DataTexture` factories (`RGBAFormat`, `UnsignedByteType`, zero `CanvasTexture`, zero external URLs, zero glyphs/letters/digits):
        1. `honeyOakAlbedoTexture()` (`128×128`, `SRGBColorSpace`, `RepeatWrapping`, `mipmaps: true`) & `honeyOakRoughnessTexture()` (`128×128`, `NoColorSpace`, `mipmaps: false`).
        2. `quarterSawnWalnutTexture()` (`128×128`, `SRGBColorSpace`, `RepeatWrapping`, `mipmaps: true`) & `redMahoganySatinTexture()` (`128×128`, `SRGBColorSpace`, `RepeatWrapping`, `mipmaps: true`).
        3. `kashanCarpetAlbedoTexture()` (`256×256`, `SRGBColorSpace`, `ClampToEdgeWrapping`, `mipmaps: true`) & `kashanCarpetRoughnessTexture()` (`256×256`, `NoColorSpace`, `mipmaps: false`).
        4. `williamMorrisWallpaperTexture(variant?: 'clean' | 'northRainLine')` (`192×192`, `SRGBColorSpace`, `RepeatWrapping`, `mipmaps: true`) & `shakerWainscotCreamTexture()` (`128×128`, `SRGBColorSpace`, `RepeatWrapping`, `mipmaps: false`).
        5. `fireplaceBrickAlbedoTexture()` (`192×192`, `SRGBColorSpace`, `RepeatWrapping`, `mipmaps: true`), `fireplaceMortarReliefTexture()` (`192×192`, `NoColorSpace`, `mipmaps: false`), & `hearthEmberMaskTexture()` (`128×128`, `SRGBColorSpace`, `ClampToEdgeWrapping`, `alpha=0` borders).
        6. `linenCorkPinboardTexture()` (`128×128`), `bayWindowStreakLeafTexture()` (`192×192`, curved raindrop rivulets + 2 wet autumn sugar-maple leaf silhouettes, `ClampToEdgeWrapping`, `mipmaps: false`), `studyContactShadowTexture()` (`128×128`), `studyContactCoreTexture()` (`64×64`), `bankersLampPoolTexture()` (`128×128`), & `floorLampPoolTexture()` (`128×128`).
        7. `monitorScreenTexture(kind, aspect)` (`desktop2045` capped at `<= 0.28` peak luma, `privacyCurtain1922` black maintenance stripe + waveform, `popupAlert1912` crimson warning modal, `calmGuide1914` cyan/sage verification shield), `phoneDockEdgeGlowTexture()` (`64×64`), `monitorScreenPeakLuma`, `case02ScreenFollowFactor`, and `getAllCase02Textures()`.
    - Exit check: `npm run typecheck`, `npm run lint`, `npm run build` -> exit `0`; `git grep -n CanvasTexture -- src/world/case02/case02Textures.ts` -> empty output.
    - Handoff evidence: commit `case-02-environment-art/1.1: synthesize 18-texture Mulberry32 PBR and screen library`.
    - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.5, 7.2, 7.4, 7.5, 7.6_

  - [ ] 1.2 Write deterministic synthesis, border-alpha, and follow-factor property tests (`Property 1`, `Property 2`)
    - ID: `case-02-environment-art/1.2`
    - **Property 1: Deterministic, Cached, Border-Clean, Glyph-Free `DataTexture` Synthesis**
    - **Property 2: Screen & Dock Follow-Factor Clamping and Blackout Safety**
    - **Validates: Requirements 3.1, 4.1, 4.2, 4.3, 4.4, 4.5, 7.2, 7.4, 7.6, 8.2**
    - Depends on: `1.1`
    - Owns: `src/world/case02/case02Textures.test.ts`
    - Work:
      - Verify singleton caching across all `getAllCase02Textures()` entries, exact dimensions, `SRGBColorSpace` vs `NoColorSpace` assignment, non-zero pixel variance, and `alpha === 0` across all 4 outer edges of every `ClampToEdgeWrapping` decal/pool texture (`generateMipmaps === false`).
      - Property-test `monitorScreenTexture(kind, aspect)` over generated aspects in `[0.5, 3.0]` (`numRuns: 100`) and `case02ScreenFollowFactor` over arbitrary `emissiveIntensity` / `baseIntensity` inputs (`0` on null/non-emissive/`base <= 0`, clamped `[0, 1]`, `0` at blackout), plus `monitorScreenPeakLuma('desktop2045') < monitorScreenPeakLuma('popupAlert1912')`.
    - Exit check: `npx vitest --run src/world/case02/case02Textures.test.ts` -> pass; Green gate.
    - Handoff evidence: commit `case-02-environment-art/1.2: property tests P1 and P2 for case02Textures`.
    - _Requirements: 3.1, 4.1, 4.2, 4.3, 4.4, 4.5, 7.2, 7.4, 7.6, 8.2_

  - [ ] 1.3 Implement pure parametric pendulum, clock-hand, catenary yarn, scare-dip, and dust-mote math
    - ID: `case-02-environment-art/1.3`
    - Covers: `R5.2`, `R5.3`, `R5.4`, `R5.7`, `R5.8`, `R6.4`, `R6.5`, `R7.3`, `R8.4`; design §2.1, §2.6
    - Depends on: none
    - Owns: `src/world/case02/art/case02ArtMath.ts`
    - Work:
      - Implement pure Node-compatible functions with zero React/DOM imports: `pendulumTheta`, `clockHandAngles`, `catenaryYarnPoints`, `snappedYarnHalves`, `bankersLampDipFactor`, `webcamLedIntensity`, `curtainGustOffset`, and `dustMoteOffset`.
      - Enforce strict freeze when `pauseOpen || reduceEffects` is true and enforce `<= 3` flashes/sec when `reduceEffects` is false (`0` strobes when `reduceEffects` is true).
    - Exit check: `npm run typecheck`, `npm run lint`, `npm run build` -> exit `0`.
    - Handoff evidence: commit `case-02-environment-art/1.3: pure parametric art math and scare envelopes`.
    - _Requirements: 5.2, 5.3, 5.4, 5.7, 5.8, 6.4, 6.5, 7.3, 8.4_

  - [ ] 1.4 Write motion-freeze, flash-ceiling, and catenary yarn property tests (`Property 5`, `Property 6`)
    - ID: `case-02-environment-art/1.4`
    - **Property 5: Motion Freeze Under `pauseOpen || reduceEffects` and Flash-Rate Ceiling**
    - **Property 6: 3D Catenary Yarn Sag and `C2_SCARE_05` Recoil Continuity**
    - **Validates: Requirements 5.2, 5.3, 5.4, 5.7, 5.8, 6.4, 6.5, 7.3, 8.4**
    - Depends on: `1.3`
    - Owns: `src/world/case02/art/case02ArtMath.test.ts`
    - Work:
      - Property-test (`numRuns: 200`) `pendulumTheta`, `dustMoteOffset`, and `curtainGustOffset` under `pauseOpen: true` and `reduceEffects: true` (`0` delta across arbitrary timestamps), plus sliding `1,000 ms` peak-counting over `bankersLampDipFactor` and `webcamLedIntensity` (`<= 3` peaks normal, `0` strobes reduced).
      - Property-test `catenaryYarnPoints` endpoint exactness and interior downward sag (`point[k].y < lerp(from.y, to.y, k/N)`) and `snappedYarnHalves` monotonic downward recoil on `snapProgress01 ∈ (0, 1]`.
    - Exit check: `npx vitest --run src/world/case02/art/case02ArtMath.test.ts` -> pass; Green gate.
    - Handoff evidence: commit `case-02-environment-art/1.4: property tests P5 and P6 for case02ArtMath`.
    - _Requirements: 5.2, 5.3, 5.4, 5.7, 5.8, 6.4, 6.5, 7.3, 8.4_

  - [ ] 1.5 Author the 5 original narrative and forensic vector SVG illustrations (P1)
    - ID: `case-02-environment-art/1.5`
    - Covers: `R1.5`, `R9.1`–`R9.4`, `R11.1`; design §3, `DD-4`, `DD-5`
    - Depends on: none
    - Owns: `src/ui/case02/art/OhioDigestPhotoArt.tsx`, `src/ui/case02/art/MargaretEmilyPortraitArt.tsx`, `src/ui/case02/art/RetirementPlaqueArt.tsx`, `src/ui/case02/art/RemotePrivacyDiagramArt.tsx`, `src/ui/case02/art/OhioHouseMapArt.tsx`, `src/ui/case02/art/index.ts`
    - Work:
      - Build all 5 inline JSX `<svg>` components matching design §3 interfaces and `viewBox` dimensions (`640×240`, `360×280`, `420×260`, `600×220`, `480×320`).
      - Ensure `role="img"`, `aria-label={label}`, `focusable="false"`, zero external URLs or `<image>` tags, zero static `id="..."` attributes (use inline paint or `React.useId()`), zero `data-testid`/`data-evidence` inside SVG subtrees, warm dignified depiction of fictional Margaret & Emily, and abstract non-geographic endpoint iconography in `RemotePrivacyDiagramArt`.
    - Exit check: `npm run typecheck`, `npm run lint`, `npm run build` -> exit `0`.
    - Handoff evidence: commit `case-02-environment-art/1.5: 5 narrative and forensic vector SVG illustrations`.
    - _Requirements: 1.5, 9.1, 9.2, 9.3, 9.4, 11.1_

  - [ ] 1.6 Write SVG accessibility, bilingual diacritic, and multi-mount zero-duplicate-ID property tests (`Property 7`)
    - ID: `case-02-environment-art/1.6`
    - **Property 7: Vector SVG Accessibility, Static Purity, and Multi-Mount ID Safety**
    - **Validates: Requirements 9.1, 9.2, 9.3, 9.4, 10.2, 11.1**
    - Depends on: `1.5`
    - Owns: `src/ui/case02/art/case02SvgArt.test.tsx`
    - Work:
      - In `jsdom`, property-test arbitrary non-empty `EN` and `VI` diacritic strings (`ắ, ệ, ỗ, ư, đ`) across all 5 components (`numRuns: 100`), mounting two instances of each component simultaneously in one container and asserting exact `role="img"` + `aria-label` binding, valid `viewBox`, `0` `http:`/`https:`/`<image>` nodes, `0` internal `data-testid`/`data-evidence`, and `0` duplicate `id` attributes across `container.querySelectorAll('[id]')`.
    - Exit check: `npx vitest --run src/ui/case02/art/case02SvgArt.test.tsx src/ui/selectors-only.test.ts` -> pass; Green gate.
    - Handoff evidence: commit `case-02-environment-art/1.6: property test P7 for Case 02 vector SVGs`.
    - _Requirements: 9.1, 9.2, 9.3, 9.4, 10.2, 11.1_

---

### `C2A-M2` — 1920s Ohio Craftsman Architecture, Storm Bay Alcove & Parametric 3D Props

- [ ] 2. Construct the 3-zone Craftsman interior skin, storm bay alcove, and 9 parametric prop modules
  - Parallel: `2.1`, `2.2`, and `2.3` own disjoint files under `src/world/case02/art/` and run in parallel in Wave 1 once `1.1` and `1.3` (plus `case02Layout.ts` from `case-02-investigation-study`) are on base; `2.4` verifies the full assembly.

  - [ ] 2.1 Build `CraftsmanRoomArt.tsx` and `BayWindowAlcove.tsx` (`C2-A01`, `C2-A02`)
    - ID: `case-02-environment-art/2.1`
    - Covers: `R2.1`–`R2.3`, `R3.3`, `R3.4`, `R6.1`–`R6.5`; design §2.2 (`C2-A01`, `C2-A02`), §2.3, `DD-2`–`DD-4`
    - Depends on: `1.1`, `1.3`, `case-02-investigation-study/1.1` (`case02Layout.ts` constants)
    - Owns: `src/world/case02/art/CraftsmanRoomArt.tsx`, `src/world/case02/art/BayWindowAlcove.tsx`
    - Work:
      - `CraftsmanRoomArt.tsx`: honey-oak plank floor (`T-01` + `T-02`), centered crimson/gold Kashan rug (`T-05` + `T-06` at `y = 0.0022 m`), Shaker cream wainscot & door casings (`T-08`), sage William Morris wallpaper (`T-07`, with `'northRainLine'` localized strictly beside the North bay), 5 quarter-sawn walnut coffered ceiling beams (`T-03`), SW entry door & hall tree dressing, West bookcases with elementary-school book spines, floor/desk shade pools (`T-15`), and dual-layer furniture contact shadows (`T-14`).
      - `BayWindowAlcove.tsx`: 3-faceted recessed bay at `(0.00, 0.00, -4.20)` following the exact Z-layer stack of design §2.3: transformer silhouette at `z = -4.95` (flashing cyan-white on `C2_SCARE_04`, smooth swell on `reduceEffects`), 3 swaying bare maple silhouettes & streetlamp at `-4.72..-4.55`, `110` instanced rain streaks (`InstancedMesh`, `renderOrder={0}`) at `-4.44..-4.28`, 3 wet leaf-streaked glass panes (`T-13`, `renderOrder={2}`, `depthWrite={false}`) at `-4.24`, sloped oak sill & mullions at `-4.21..-4.18`, and parted sheer curtains at `-4.14` (frozen on `pauseOpen || reduceEffects`).
      - Set `raycast={noRaycast}` on `100%` of meshes; keep walk strip `x ∈ [-1.40, -0.80]`, `z ∈ [-1.35, 2.75]` clear above `y = 0.005 m`.
    - Exit check: `npm run typecheck`, `npm run lint`, `npm run build` -> exit `0`.
    - Handoff evidence: commit `case-02-environment-art/2.1: Craftsman 3-zone room art and 3-faceted storm bay alcove`.
    - _Requirements: 2.1, 2.2, 2.3, 3.2, 3.3, 3.4, 6.1, 6.2, 6.3, 6.4, 6.5_

  - [ ] 2.2 Build `GrandfatherClock3D.tsx`, `WingbackChair3D.tsx`, `EndTableCluster.tsx`, and `HearthMantelArt.tsx` (`C2-A03`, `C2-A08`, `C2-A09`)
    - ID: `case-02-environment-art/2.2`
    - Covers: `R2.4`, `R2.5`, `R5.1`, `R5.2`, `R5.4`, `R5.6`, `R7.5`, `R7.6`, `R8.2`; design §2.2, §2.5, §2.6
    - Depends on: `1.1`, `1.3`, `case-02-investigation-study/1.1`
    - Owns: `src/world/case02/art/GrandfatherClock3D.tsx`, `src/world/case02/art/WingbackChair3D.tsx`, `src/world/case02/art/EndTableCluster.tsx`, `src/world/case02/art/HearthMantelArt.tsx`
    - Work:
      - `GrandfatherClock3D.tsx` (`[-3.48, 0, 1.90]`, `2.28 m`): walnut case (`T-03`), `ExtrudeGeometry` swan-neck pediment crown + `Lathe` brass finial, glyph-free 12-tick lunar dial driven by `clockHandAngles(clockMinutes)`, dual `Lathe` brass weights, beveled glass door (`renderOrder={2}`), and brass bob pendulum driven by `pendulumTheta` (freezes on `pauseOpen || reduceEffects`; spins backward on `C2_SCARE_06`).
      - `WingbackChair3D.tsx` (`[2.68, 0.00, 2.42]`, centered inside `SE_WINGBACK_CHAIR_BOX`) & `EndTableCluster.tsx` (`OBJ_05` at `[1.78, 0.74, 1.82]`): `Extrude` wingback cheeks, 6-button tufted forest-green cushions, `Lathe` mahogany legs, knitted throw, `Lathe` walnut pedestal table, pleated brass floor lamp + `floorLampPoolTexture`, chamomile tea mug + saucer + steam card (static under `pauseOpen || reduceEffects`), and `68°` angled oak phone dock with `PhoneDockGlow` (`phoneDockEdgeGlowTexture` × `case02ScreenFollowFactor`).
      - `HearthMantelArt.tsx` (`OBJ_03` at `[3.18, 1.56, -0.30]`): red-brick chimney (`T-09` + `T-10`), `Extrude` ogee-corbelled oak mantel (`>= 1.6:1` contrast against wallpaper), arched brass mesh fire screen, breathing `hearthEmberMaskTexture` bed, tilted maple portrait frame, beveled walnut-brass retirement plaque silhouette, and `Lathe` tambour mantel clock (`clockHandAngles`).
    - Exit check: `npm run typecheck`, `npm run lint`, `npm run build` -> exit `0`.
    - Handoff evidence: commit `case-02-environment-art/2.2: grandfather clock, wingback parlor cluster, phone dock and hearth mantel`.
    - _Requirements: 2.4, 2.5, 5.1, 5.2, 5.4, 5.6, 7.5, 7.6, 8.2_

  - [ ] 2.3 Build `BankersLamp3D`, `SpiralPlanner3D`, `AllInOneMonitor3D`, `CredenzaDossierArt`, `CorkPinboard3D`, and `DustMotesInstanced` (`C2-A04`–`C2-A07`, `C2-A10`, `C2-A11`)
    - ID: `case-02-environment-art/2.3`
    - Covers: `R3.1`, `R3.5`, `R5.1`, `R5.3`, `R5.5`–`R5.8`, `R7.1`–`R7.4`, `R7.6`, `R8.1`–`R8.3`; design §2.2, §2.5, §2.6
    - Depends on: `1.1`, `1.3`, `case-02-investigation-study/1.1`
    - Owns: `src/world/case02/art/BankersLamp3D.tsx`, `src/world/case02/art/SpiralPlanner3D.tsx`, `src/world/case02/art/AllInOneMonitor3D.tsx`, `src/world/case02/art/CredenzaDossierArt.tsx`, `src/world/case02/art/CorkPinboard3D.tsx`, `src/world/case02/art/DustMotesInstanced.tsx`, `src/world/case02/art/index.ts`
    - Work:
      - `BankersLamp3D.tsx`: `Lathe` stepped brass base, curved `Tube` stem, beaded pull-chain, `Extrude` curved emerald cased-glass shade + white liner, and `bankersLampPoolTexture` desk decal dipping via `bankersLampDipFactor` on `C2_SCARE_02`.
      - `SpiralPlanner3D.tsx` (`OBJ_01` at `[-1.10, 0.80, -2.05]`): twin open cream pages, 18-turn `HelixCurve` `TubeGeometry` wire-O binding, glyph-free ink-band rules, folded tortoiseshell bifocals (`renderOrder={2}`), brass fountain pen (uncapped at `20:45`, capped at `19:12`), and `$48,500` wire receipt slip (`receiptsVisible`).
      - `AllInOneMonitor3D.tsx` (`OBJ_04` at `[-0.15, 1.05, -2.10]`): curved aluminum stand, slim `24"` bezel, wireless keyboard/mouse, `MonitorScreenFace` (`monitorScreenTexture(screenKind)` × `case02ScreenFollowFactor`), and `2.5 mm` `art-c2-webcam-led` green LED driven by `webcamLedIntensity` on `C2_SCARE_01`.
      - `CredenzaDossierArt.tsx` (`OBJ_02` at `[-3.05, 0.88, -3.60]`): mahogany credenza trim, 3 gusseted Kraft accordion folders, 2 sealed bank envelopes, brass blotter lamp.
      - `CorkPinboard3D.tsx` (`OBJ_06` at `[-3.72, 1.52, -0.50]`): carved oak frame, `linenCorkPinboardTexture`, 6 progressive index-card planes (`E1`–`E6`), `Lathe` brass pushpins, 3D sagged catenary `TubeGeometry` red/amber/teal yarn links (`catenaryYarnPoints`), and recoiled snapped `H3` yarn (`snappedYarnHalves` on `C2_SCARE_05`).
      - `DustMotesInstanced.tsx`: single `64`-instance `InstancedMesh` modulated by `penlightActive` & banker's lamp proximity, freezing matrix updates when `pauseOpen || reduceEffects`.
    - Exit check: `npm run typecheck`, `npm run lint`, `npm run build` -> exit `0`.
    - Handoff evidence: commit `case-02-environment-art/2.3: study desk props, 24in monitor webcam LED, 3D catenary pinboard and instanced dust motes`.
    - _Requirements: 3.1, 3.5, 5.1, 5.3, 5.5, 5.6, 5.7, 5.8, 7.1, 7.2, 7.3, 7.4, 7.6, 8.1, 8.2, 8.3_

  - [ ] 2.4 Write pure-Node 3D geometry, `noRaycast`, walk-strip clearance, triangle/light budget & boundary property tests (`Property 4`, `Property 8`)
    - ID: `case-02-environment-art/2.4`
    - **Property 4: Raycast Immunity and Straight-Walk Corridor Clearance**
    - **Property 8: Selector-Only Access and ESLint Layer Boundary Compliance**
    - **Validates: Requirements 1.1, 1.2, 1.3, 3.2, 3.4, 5.1, 11.1**
    - Depends on: `2.1`, `2.2`, `2.3`
    - Owns: `src/world/case02/art/case02ArtScene.test.ts`
    - Work:
      - Inspect the instantiated R3F/Three geometry descriptors and pure builders across `src/world/case02/art/**`: verify `100%` of meshes assign `raycast === noRaycast`, `0` meshes with `maxY > 0.005 m` overlap `x ∈ [-1.40, -0.80]`, `z ∈ [-1.35, 2.75]`, total geometry triangle count `<= 45,000`, `0` `.glb`/`.gltf` references, and zero imports from Case #01 `src/world/{room,art,flashback}/**`.
      - Run `src/ui/selectors-only.test.ts` and ESLint programmatic check across `src/world/case02/**` and `src/ui/case02/art/**`.
    - Exit check: `npx vitest --run src/world/case02/art/case02ArtScene.test.ts src/ui/selectors-only.test.ts` -> pass; Green gate.
    - Handoff evidence: commit `case-02-environment-art/2.4: property tests P4 and P8 for 3D raycast, walk-strip, triangle budget and boundaries`.
    - _Requirements: 1.1, 1.2, 1.3, 3.2, 3.4, 5.1, 11.1_

---

### `C2A-M3` — Cross-Spec Scene/Scare Wiring, 2D Overlay SVG Integration & `CREDITS.md`

- [ ] 3. Wire 3D environment art, 2D vector SVGs, and `CREDITS.md` in their designated join turns
  - Parallel: `3.1`, `3.2`, and `3.3` own disjoint target files (`src/world/case02/*` vs `src/ui/case02/*` vs `src/world/assets/CREDITS.md`) and run in parallel in Wave 2 once their sibling scene/overlay hosts have landed.

  - [ ] 3.1 Wire `20:45` Present & `19:12` POV 3D art and scare states into Case #02 World scenes (`J-C2-1`–`J-C2-4`)
    - ID: `case-02-environment-art/3.1`
    - Covers: `R1.2`, `R1.6`, `R3.1`, `R3.4`, `R7.2`–`R7.6`, `R8.1`–`R8.4`; design §2.4, §2.5, §6 (`J-C2-1`–`J-C2-4`)
    - Depends on: `2.4`, `case-02-investigation-study` (`MargaretStudyRoom`, `Case02PresentScene`, `Case02Scares`), `case-02-rewind-and-notebook` (`Case02FlashbackScene`)
    - Owns: `src/world/case02/MargaretStudyRoom.tsx`, `src/world/case02/Case02PresentScene.tsx`, `src/world/case02/Case02FlashbackScene.tsx`, `src/world/case02/Case02Scares.tsx`
    - Work:
      - Mount `<CraftsmanRoomArt />` and `<BayWindowAlcove />` once inside `MargaretStudyRoom.tsx` so the room shell stays mounted across `ACT1`–`ACT4` (`0` Canvas remounts). When tuning `Case02PresentScene.tsx` lighting (`design.md` §2.4), strictly preserve `case-02-investigation-study`'s `1 AmbientLight + 4 PointLights` (`castShadow={false}`) contract (`Case02LightBudget.test.ts` green) alongside `InvestigatorPenlightRig`'s `1 SpotLight` (`castShadow={false}`).
      - Mount all hero parametric props in `Case02PresentScene.tsx` (`20:45`: `receiptsVisible: true`, `clockMinutes: 1245`, `desktop2045` / `privacyCurtain1922`) and `Case02FlashbackScene.tsx` (`19:12–19:14`: `receiptsVisible: false`, `clockMinutes: 1152`, `popupAlert1912` -> `calmGuide1914` on safe verification choice), wiring `C2_SCARE_01`..`06` elapsed state and `penlightActive` exclusively through `getCase02LifecyclePhase`, `getCase02CollectedEvidence`, `getCase02SolvedHypotheses`, `getCase02PlayedScares`, and `Case02ArtVisualState`.
    - Exit check: `npx vitest --run src/world/case02 src/ui/selectors-only.test.ts` -> pass; Green gate.
    - Handoff evidence: commit `case-02-environment-art/3.1: wire Craftsman 3D art and scare visuals across 20:45 and 19:12 scenes`.
    - _Requirements: 1.2, 1.6, 3.1, 3.4, 7.2, 7.3, 7.4, 7.5, 7.6, 8.1, 8.2, 8.3, 8.4_

  - [ ] 3.2 Wire the 5 vector SVG illustrations into Case #02 2D overlays and briefing/board headers (`J-C2-6`)
    - ID: `case-02-environment-art/3.2`
    - Covers: `R9.1`–`R9.5`, `R10.1`–`R10.4`; design §3, §6 (`J-C2-6`)
    - Depends on: `1.6`, `case-02-investigation-study` (`Case02Briefing`, `Case02Board`, `MargaretComputer`, `MargaretPhone`, `MantelKeepsakeOverlay`)
    - Owns: `src/ui/case02/Case02Briefing.tsx`, `src/ui/case02/Case02Board.tsx`, `src/ui/case02/overlays/MargaretComputer.tsx`, `src/ui/case02/overlays/MargaretPhone.tsx`, `src/ui/case02/overlays/MantelKeepsakeOverlay.tsx`
    - Work:
      - Mount `OhioHouseMapArt` in `Case02Briefing.tsx` and `Case02Board.tsx`, `OhioDigestPhotoArt` and `RemotePrivacyDiagramArt` in `MargaretComputer.tsx` (preserving visible `"Simulated dossier material"` / `"Tư liệu mô phỏng"` badges), `MargaretEmilyPortraitArt` (`variant="phone"`) in `MargaretPhone.tsx` `Photos`, and `MargaretEmilyPortraitArt` (`variant="mantel"`) + `RetirementPlaqueArt` in `MantelKeepsakeOverlay.tsx`.
      - Pass all `label` and plaque text props through `t(language, key)` (`EN` & `VI`), keeping `Evidence_Text >= 16 CSS px`, `>= 4.5:1` contrast, and keyboard focus rings unobstructed.
    - Exit check: `npx vitest --run src/ui/case02 src/ui/selectors-only.test.ts` -> pass; Green gate.
    - Handoff evidence: commit `case-02-environment-art/3.2: wire 5 vector SVG illustrations into Case 02 overlays and headers`.
    - _Requirements: 9.1, 9.2, 9.3, 9.4, 9.5, 10.1, 10.2, 10.3, 10.4_

  - [ ] 3.3 Append Case #02 procedural 3D & SVG credits to `CREDITS.md` and verify non-destructive superset (`Property 9`, `J-C2-7`)
    - ID: `case-02-environment-art/3.3`
    - **Property 9: Non-Destructive `CREDITS.md` Superset Invariant**
    - **Validates: Requirements 11.2, 11.3**
    - Depends on: `2.4`, `1.6`
    - Owns: `src/world/assets/CREDITS.md`, `src/world/case02/art/creditsAudit.test.ts`
    - Work:
      - Append `## Case #02: The Other End — Procedural 3D & Vector Art` to `src/world/assets/CREDITS.md` documenting `case02Textures.ts`, `case02ArtMath.ts`, all 10 R3F prop modules in `src/world/case02/art/`, and all 5 TSX vector SVGs in `src/ui/case02/art/` as original project works (`0` Case #01 lines deleted or edited).
      - Write `creditsAudit.test.ts` asserting `15/15` Case #01 identifiers (`lightPools.ts`..`PlusJakartaSans-Variable.ttf`) and `100%` of Case #02 art filenames exist in `src/world/assets/CREDITS.md`.
    - Exit check: `npx vitest --run src/world/case02/art/creditsAudit.test.ts` -> pass; Green gate.
    - Handoff evidence: commit `case-02-environment-art/3.3: append Case 02 procedural art credits and superset test P9`.
    - _Requirements: 11.2, 11.3_

---

### `C2A-M4` — Headless 20-Shot `virtualPointerLock.ts` Suite, WebGL `perfProbe` & Round QA

- [ ] 4. Verify all 20 Shots and WebGL budgets in headless Chromium and publish `capture-log.md`

  - [ ] 4.1 Build `case02Shots.ts`, headless `case02Capture.spec.ts`, and `case02Perf.spec.ts` (`Property 3`, `Property 10`)
    - ID: `case-02-environment-art/4.1`
    - **Property 3: Spawn Focal Luminance Dominance and Hearth Mantel Contrast**
    - **Property 10: WebGL Frame Geometry, Light Count, and Bundle Ceiling Compliance**
    - **Validates: Requirements 2.4, 3.1, 3.4, 5.1, 12.1, 12.2, 12.3, 12.4, 12.6**
    - Depends on: `3.1`, `3.2`, `3.3`, `case-02-investigation-study` (`virtualPointerLock.ts`)
    - Owns: `tests/e2e/case02-art/case02Shots.ts`, `tests/e2e/case02-art/case02Capture.spec.ts`, `tests/e2e/case02-art/case02Perf.spec.ts`, `tests/e2e/case02-art/case02Shots.test.ts`
    - Work:
      - `case02Shots.ts`: encode `C2-S01`..`C2-S20`, `ART_VIEWPORTS` (`1280×720`, `1920×1080`), `C2_S01_CROPS`, and `C2_S05_CROPS` exactly as in design §4.
      - `case02Capture.spec.ts` (skipped unless `CASE02_ART_CAPTURE=1`): install `virtualPointerLock.ts` via `page.addInitScript`, navigate every Shot on `--project=chromium-headless` with keyboard/mouse and `page.clock`, decode PNGs via `node:zlib`, assert `C2-S01` `plannerPool.p95 >= monitorScreen.p95` (`R3.1`), `C2-S05` contrast `>= 1.6:1` (`R2.4`), and `C2-S13` blackout luma `<= 0.005` (`R7.6`), and write SHA-256 JSON summaries to `${ART_OUT_DIR}/case02-<sha>/`.
      - `case02Perf.spec.ts` (skipped unless `CASE02_ART_PERF=1`): sample the 10 `perfTarget` Shots (`60` discard, `600` record × `3` repeats) via `perfProbe.ts` (read-only import, `J-C2-5`) and assert `drawCalls <= 165`, `triangles <= 45,000`, and `programsLinked <= 28`.
      - `case02Shots.test.ts`: pure Vitest guard checking all 20 Shot definitions, crop bounds inside `1280×720` / `1920×1080`, and scanning `tests/e2e/case02-art/**` to guarantee `0` occurrences of `--headed`, `headless: false`, or `waitForTimeout`.
    - Exit check: `npx vitest --run tests/e2e/case02-art/case02Shots.test.ts` -> pass; `npm run build && npx playwright test tests/e2e/case02-art --project=chromium-headless` (without env vars -> cleanly skipped; with `CASE02_ART_CAPTURE=1` & `CASE02_ART_PERF=1` -> 100% pass); Green gate.
    - Handoff evidence: commit `case-02-environment-art/4.1: headless 20-shot virtualPointerLock capture and WebGL perfProbe suite`.
    - _Requirements: 2.4, 3.1, 3.4, 5.1, 12.1, 12.2, 12.3, 12.4, 12.6_

  - [ ] 4.2 Execute full 20-shot Same-Angle-Pair & WebGL QA round and author `capture-log.md`
    - ID: `case-02-environment-art/4.2`
    - Covers: `R2.6`, `R10.1`–`R10.4`, `R11.1`–`R11.3`, `R12.1`–`R12.6`; design §5.2, §5.3, requirements "Criteria Awaiting a Human Look"
    - Depends on: `4.1`
    - Owns: `.kiro/specs/case-02-environment-art/capture-log.md`
    - Work:
      - Run `npm run build`, record raw & gzipped `dist/assets` bundle sizes (`<= +35 kB` JS + CSS gzip delta, `0` `.glb`/`.webp`), and run headless `CASE02_ART_CAPTURE=1` (`C2-S01`..`C2-S20` at `720p` & `1080p`, `EN` & `VI`) + `CASE02_ART_PERF=1` + `tests/e2e/readability.spec.ts` on `--project=chromium-headless`.
      - Drop or merge any decorative sub-mesh that breaches a threshold (`R12.5`), re-verify, and populate all 8 sections of `.kiro/specs/case-02-environment-art/capture-log.md` (`SHA-256` digests, `C2-S01` & `C2-S05` crop tables, `perfProbe` table, `C2-A01`–`C2-A11` + 5 SVG keep/drop ledger, `CREDITS.md` `git grep` output, `0` HUD/clipping audit, and Reviewer sign-off checklist).
    - Exit check: `npm run typecheck`, `npm run test`, `npm run lint`, `npm run build` -> exit `0`; headless Playwright suite -> `100%` green.
    - Review: required. Independent Reviewer inspects captured `Same_Angle_Pairs` (`C2-S01`..`C2-S20`) on a calibrated monitor and signs off all items in requirements "Criteria Awaiting a Human Look on a Real Monitor".
    - Handoff evidence: commit `case-02-environment-art/4.2: complete 20-shot capture-log and WebGL round QA`.
    - _Requirements: 2.6, 10.1, 10.2, 10.3, 10.4, 11.1, 11.2, 11.3, 12.1, 12.2, 12.3, 12.4, 12.5, 12.6_

---

## Parallel Waves & Turn Rules

| Milestone | Wave(s) | Tasks | Primary Outputs | Checkpoint / Exit Gate |
|---|---|---|---|---|
| **`C2A-M1`** | `0`, `1` | `1.1`–`1.6` | `case02Textures.ts` (18 PBR/decal/screen `DataTexture`s), `case02ArtMath.ts`, 5 inline TSX SVGs, `Property 1`, `2`, `5`, `6`, `7` | `npx vitest --run src/world/case02/case02Textures.test.ts src/world/case02/art/case02ArtMath.test.ts src/ui/case02/art/case02SvgArt.test.tsx` -> `0` failures |
| **`C2A-M2`** | `2`, `3` | `2.1`–`2.4` | `CraftsmanRoomArt`, `BayWindowAlcove`, 9 curved/articulated R3F prop modules, `Property 4`, `8` | `100%` `noRaycast`, walk strip clear, `triangles <= 45,000`, `selectors-only` + `eslint` `0` errors |
| **`C2A-M3`** | `4` | `3.1`–`3.3` | `20:45` + `19:12` scene & scare wiring (`J-C2-1`–`J-C2-4`), 5 SVG overlay mounts (`J-C2-6`), `CREDITS.md` (`Property 9`, `J-C2-7`) | Full Vitest suite + `npm run build` (`<= +35 kB` gzip delta, `0` `.glb`/`.webp`) + `15/15` Case #01 credits preserved |
| **`C2A-M4`** | `5`, `6` | `4.1`–`4.2` | `case02Shots.ts`, headless `virtualPointerLock.ts` `case02Capture.spec.ts` & `case02Perf.spec.ts` (`Property 3`, `10`), `capture-log.md` | All `20` Shots (`720p` & `1080p`, `EN` & `VI`) + `drawCalls <= 165`, `triangles <= 45,000`, `programsLinked <= 28` |

### Integrator Pre-Assignment & Shared-File Turn Notes

- **Wave 0 (Disjoint Foundations):** `1.1` -> `1.2`, `1.3` -> `1.4`, and `1.5` -> `1.6` run concurrently across up to three workers with zero shared files and zero dependencies on `case-02-investigation-study` or `case-02-rewind-and-notebook`.
- **Wave 1 (`C2A-M2` 3D Prop Construction):** `2.1`, `2.2`, and `2.3` run concurrently across three workers once `1.1`, `1.3`, and `src/world/case02/case02Layout.ts` (`case-02-investigation-study/1.1`) are on base; `2.4` closes `C2A-M2` once all three merge.
- **Wave 2 (`C2A-M3` Cross-Spec Wiring & Credits):**
  - Before assigning `3.1` or `3.2`, verify via `git for-each-ref 'refs/heads/task/case-02-*'` and `git worktree list` that no open `case-02-investigation-study` or `case-02-rewind-and-notebook` branch is concurrently editing the target host scene/overlay file (`J-C2-1`–`J-C2-6`).
  - Before assigning `3.3` (`src/world/assets/CREDITS.md`, `J-C2-7`), verify no sibling branch has uncommitted or unmerged changes to `CREDITS.md`; `3.3` appends strictly at EOF and runs `creditsAudit.test.ts` (`Property 9`).
- **Wave 3 & 4 (`C2A-M4` Headless Verification & QA Log):**
  - `4.1` imports `tests/e2e/helpers/virtualPointerLock.ts` and `tests/e2e/environment-art/perfProbe.ts` strictly read-only (`J-C2-5`).
  - Both `4.1` and `4.2` execute Playwright **exclusively** with `--project=chromium-headless` (never `--headed` or `headless: false`) so host Windows developer machines never experience OS physical mouse-cursor lock.

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1.1", "1.3", "1.5"] },
    { "id": 1, "tasks": ["1.2", "1.4", "1.6"] },
    { "id": 2, "tasks": ["2.1", "2.2", "2.3"] },
    { "id": 3, "tasks": ["2.4"] },
    { "id": 4, "tasks": ["3.1", "3.2", "3.3"] },
    { "id": 5, "tasks": ["4.1"] },
    { "id": 6, "tasks": ["4.2"] }
  ]
}
```
