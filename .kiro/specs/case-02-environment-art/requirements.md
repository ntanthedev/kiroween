# Requirements Document

## Introduction

`case-02-environment-art` defines the procedural 3D environment art, physically inspired material palette, articulated parametric furniture and evidence props, device screen graphics, 2D narrative/forensic vector illustrations, and headless visual/performance verification suite for **"Case #02: The Other End"** (*Hồ sơ #02 — Đầu dây bên kia*). It governs how Margaret Wilson's 1920s Ohio Craftsman three-zone Study-Parlor, SW Foyer Threshold, and 3-Panel North Storm Bay Alcove (`7.6 m × 8.4 m × 3.05 m`) look and react at **20:45** (`ACT1` and `ACT2`, the Aftermath / Present state) and at **19:12–19:14** (`ACT3`, the Pre-Call Reconstruction / Margaret POV state), how the 24-inch All-in-One Desktop (`OBJ_04`) and SE Smartphone Charging Dock (`OBJ_05`) communicate cyber-intrusion state without 3D text glyphs, how the five vector SVG illustrations in `src/ui/case02/art/` support investigation without stereotyping, and how every visual addition is verified at `1280 × 720` and `1920 × 1080` under strict WebGL budgets.

**Sources of truth.** Read in `AGENTS.md` order:
1. Steering files: `.kiro/steering/product.md`, `.kiro/steering/tech.md`, `.kiro/steering/structure.md`, and `.kiro/steering/visual-direction.md`.
2. Canonical plot and acceptance rules: [`docs/story/CASE_02_THE_OTHER_END.md`](../../../docs/story/CASE_02_THE_OTHER_END.md) and the bilingual master scripts [`docs/story/case-02-the-other-end.md`](../../../docs/story/case-02-the-other-end.md) (EN) and [`docs/story/case-02-the-other-end.vi.md`](../../../docs/story/case-02-the-other-end.vi.md) (VI), sections 3, 4, 5, 6, 8, 9, and 10.
3. Companion Case #02 specs:
   - `case-02-the-other-end` (`C2E-R*`): pure TypeScript reducer, `E1`–`E6`, `H1`–`H3` three-verdict rules, `C2_SCARE_01`–`C2_SCARE_06` events, `19:14` POV choices, and 4-Pillar Epistemic Review.
   - `case-02-investigation-study` (`C2S-R*`): `7.6 m × 8.4 m × 3.05 m` `CASE02_LAYOUT`, collision boxes, `OBJ_01`–`OBJ_06` anchors and walked poses, `InvestigatorPenlightRig` (`F` key), `Case02Scares`, and 2D forensic overlays.
   - `case-02-rewind-and-notebook` (`C2N-R*`): `C2_SCARE_06` `20:45 -> 19:12` tape-seek rewind schedule, `CASE02_SEAT_FRAMINGS` (`y = 1.18 m`), `Case02RoomLook`, ACT3 4-beat Margaret POV, and ACT4 *The Notebook* debrief + `1080 × 1920` rule card.
4. Reference craft baseline: `.kiro/specs/case-01-environment-art/` and `src/world/art/{proceduralTextures,lightPools,laptopScreens,cobwebGeometry,RoomArchitectureArt,PresentArtProps,FlashbackArtProps}.ts(x)` on `Base: 701ab88`.

**IDs.** Each acceptance criterion has a stable identifier `R<requirement>.<item>`. Architectural decisions in this document are `D-<n>`; cross-spec questions/constraints are `OQ-<n>`.

**Baseline.** The repository baseline is `701ab88` on `task/case-02-the-other-end`, where rough prototype blocks (`src/world/case02/case02Blocks.ts`, `Case02PresentProps.tsx`) are superseded cleanly by the standalone 4-spec Case #02 architecture (`MargaretStudyRoom`, `Case02PresentScene`, `Case02FlashbackScene`). Case #01 files remain 100% untouched.

**Priorities.**
- **P0 (Core 3D Atmosphere, PBR Palette, Parametric Props, Screens, Scare Sync & Perf Gate):** `R1`–`R8` and `R10`–`R12`.
- **P1 (Original Narrative & Forensic Vector SVG Illustrations):** `R9` (`src/ui/case02/art/*.tsx`), wired into the five 2D dossier/keepsake surfaces. Both P0 and P1 are scheduled in `tasks.md` (`C2A-M1`–`C2A-M4`); P0 can ship anverified capture round independently if P1 wiring waits on a UI turn.

**Out of scope.** Case #01 world, UI, locales, or specs (`src/world/room/**`, `src/world/art/**`, `src/world/flashback/**`, `src/ui/overlays/**`, `.kiro/specs/case-01-*`); Case #02 engine state transitions, actions, or scoring (`case-02-the-other-end`); collision boxes, targeting math, pointer-lock reducer, or forensic DOM logic (`case-02-investigation-study`); sequencer `atMs` clocks, WebAudio synthesis (`src/app/case02Sound.ts`), or PNG rule-card canvas rendering (`case-02-rewind-and-notebook`); external `.glb`/`.gltf` binaries, online AI assets, or runtime network requests.

---

## Glossary

- **Case02_Store**, **Case02_State**, **Case02_Phase**, **Case02_Event**, **Inspection_Marks**, **Reduce_Effects**, **Language**: As defined in `case-02-the-other-end`.
- **Margaret_Study_Room**: The standalone `7.6 m × 8.4 m × 3.05 m` (`x ∈ [-3.80, 3.80]`, `z ∈ [-4.20, 4.20]`, `y ∈ [0, 3.05]`) 1920s Ohio Craftsman interior mounted for Case #02 across `ACT1`–`ACT4` (`C2S-R2.1`).
- **Study_Desk_Zone**: The North-Central work zone (`z ∈ [-2.65, -1.35]`) containing Margaret's oak study desk, `SpiralPlanner3D` (`OBJ_01`), `BankersLamp3D`, `AllInOneMonitor3D` (`OBJ_04`), and pushed-aside desk chair.
- **Credenza_Dossier_Alcove**: The North-West alcove (`x ∈ [-3.65, -2.35]`, `z ∈ [-3.95, -2.95]`) housing the red-mahogany credenza and `CredenzaDossierArt` (`OBJ_02`).
- **Hearth_Mantel_Wall**: The East masonry chimney breast (`x ∈ [2.65, 3.80]`, `z ∈ [-1.25, 0.75]`) with weathered red brick, breathing charcoal embers, and `HearthMantelArt` (`OBJ_03`).
- **Reading_Parlor_Zone**: The South-East domestic sanctuary (`x ∈ [1.15, 3.25]`, `z ∈ [0.95, 2.75]`) containing `WingbackChair3D`, `EndTableCluster`, brass pleated floor lamp, chamomile tea mug, and angled wooden smartphone dock (`OBJ_05`).
- **SW_Foyer_Threshold**: The South-West entry vestibule (`x ∈ [-3.80, -0.50]`, `z ∈ [1.40, 4.20]`) containing the Craftsman entry door, hall tree, and `GrandfatherClock3D` at `[-3.48, 0, 1.90]`.
- **Bay_Window_Alcove**: The 3-faceted recessed North storm bay window centered at `(x = 0.00, z = -4.20)` looking onto the wet porch soffit, autumn sugar maples, streetlamp, and distant utility transformer.
- **Case02RoomLook**: Display-only look descriptor derived from `Case02_Phase`, presentation step, `C2_SCARE_01`–`C2_SCARE_06`, and `POV_Choice` (`lightingMode`, `monitorScreen`, `webcamLed`, `clockHandsMinutes`, `receiptsVisible`, `yarnSnapped`).
- **Investigator_Penlight**: Case #02's dedicated toggleable (`KeyF`) warm tungsten inspection beam (`case02PenlightState.ts` + `InvestigatorPenlightRig.tsx`), strictly separate from Case #01's `flashlightState.ts`.
- **Monitor_Screen_Graphic**: One of four deterministic, glyph-free `THREE.DataTexture` layouts on `AllInOneMonitor3D` (`desktop2045`, `privacyCurtain1922`, `popupAlert1912`, `calmGuide1914`).
- **Light_Pool**: A non-emissive shade/tint decal texture (`meshBasicMaterial` with alpha, `depthWrite={false}`) that shapes apparent light falloff on desks and floors without adding WebGL light sources and goes dark during blackouts.
- **Contact_Shadow**: Dual-plane grounding shadow (`contactShadowTexture` soft penumbra + `contactCoreTexture` tight occlusion core) placed flush at `y <= 0.004 m` (or surface top `+ 0.002 m`) beneath furniture legs and tabletop props.
- **Dossier_SVG_Illustration**: One of the five original inline React `<svg>` components in `src/ui/case02/art/` (`OhioDigestPhotoArt`, `MargaretEmilyPortraitArt`, `RetirementPlaqueArt`, `RemotePrivacyDiagramArt`, `OhioHouseMapArt`).
- **Shot**: One of the 20 fixed camera poses or overlay states (`C2-S01`..`C2-S20`) defined in `design.md`, captured at `1280 × 720` and `1920 × 1080`.
- **Same_Angle_Pair**: Before-and-after PNG captures of the same `Shot` taken on the same `Capture_Machine`, build target, Chromium version, WebGL renderer string, and viewport.
- **Virtual_Pointer_Lock**: Headless Playwright pointer-lock harness (`tests/e2e/helpers/virtualPointerLock.ts`) injected via `page.addInitScript` that exercises production `AppPointerLockPort` without locking the host OS physical mouse cursor.

---

## Requirements

### Requirement 1: Visual-Only Scope, Layer Purity, and Case #01 Isolation

**User Story:** As the lead architect of Kiroween, I want the Case #02 environment art pass to elevate visual atmosphere and forensic clarity purely through isolated Case #02 art modules, so that Case #01 remains untouched and every repository boundary test stays green.

#### Acceptance Criteria

1. THE Case02_Art_Pass SHALL create and modify only procedural textures, decorative 3D meshes, pure art-math helpers, 2D SVG illustrations, and E2E capture probes inside Case #02 paths (`src/world/case02/**`, `src/ui/case02/art/**`, `tests/e2e/case02-art/**`, and append-only `src/world/assets/CREDITS.md`), and SHALL NOT edit any Case #01 file under `src/world/room/**`, `src/world/art/**`, `src/world/flashback/**`, `src/ui/overlays/**`, or `.kiro/specs/{case-engine,investigation-room,rewind-and-debrief,case-01-environment-art}/**`.
2. THE Case02_Art_Pass SHALL add no Engine Action, Reducer branch, Text_Key, timer, collision AABB, or targeting occluder; every state-driven visual difference SHALL derive solely from existing Case #02 selectors (`getCase02LifecyclePhase`, `getCase02CollectedEvidence`, `getCase02SolvedHypotheses`, `getCase02PlayedScares`, `getCase02Preferences`), `Case02RoomLook`, `case02PenlightState`, `pauseOpen`, and `C2_SCARE_01`–`C2_SCARE_06` events.
3. THE production files under `src/world/case02/**` and `src/ui/case02/art/**` SHALL obey `eslint.config.js` (`worldBoundary`, `uiBoundary`, `noRemoteBoundary`) and `src/ui/selectors-only.test.ts`, containing zero `.run` or `['run']` property accesses and zero direct property reads on `getState()` or `useEngineState()`.
4. THE Case02_Art_Pass SHALL depict psychological *remote-access home-invasion dread* within a warm, cared-for suburban Ohio home, and SHALL include zero blood, gore, corpses, ghosts, monster silhouettes, jump-scare faces, or abandoned-ruin decay (no collapsed plaster, ceiling rot, rubble, boarded windows, or room-wide cobwebs).
5. THE Case02_Art_Pass SHALL uphold the canonical ethical framing of `CASE_02_THE_OTHER_END.md`: zero visual cues, caricatures, flags, or portraits implying a caller's accent, ethnicity, nationality, or verified physical location as evidence (`C2E-R12.5`).
6. WHILE `getCase02LifecyclePhase` transitions across `ACT1`, `ACT2`, `ACT3`, and `ACT4`, THE World SHALL keep one WebGL `Canvas` and one mounted `MargaretStudyRoom` architectural shell (`C2S-R1.4`, `C2N-R4.1`), switching only time-specific prop dressing, clock hands, lighting modes, and `Monitor_Screen_Graphic` states.

---

### Requirement 2: A Lived-In 1920s Ohio Craftsman Study-Parlor with Human Dignity

**User Story:** As a Player stepping into Margaret Wilson's home at 20:45, I want her study-parlor to read immediately as the warm, dignified sanctuary of a retired elementary teacher—making the invisible remote intrusion feel like a chilling violation of a real life.

#### Acceptance Criteria

1. WHILE `Margaret_Study_Room` is rendered in `ACT1` or `ACT2`, THE World SHALL visually differentiate all three architectural zones—the North `Study_Desk_Zone` + `Credenza_Dossier_Alcove`, the East `Hearth_Mantel_Wall` + SE `Reading_Parlor_Zone`, and the `SW_Foyer_Threshold`—against the surrounding walls at both `1280 × 720` and `1920 × 1080`.
2. THE architectural skin (`CraftsmanRoomArt`) SHALL dress the `7.6 m × 8.4 m × 3.05 m` shell with honey-oak tongue-and-groove floorboards, a centered crimson-and-gold Kashan woven study rug, warm cream painted Shaker wainscot (`y ∈ [0, 0.92 m]`) with baseboards, sage-botanical William Morris wallpaper (`y ∈ [0.92, 2.81 m]`), and dark quarter-sawn walnut coffered ceiling beams (`y ∈ [2.81, 3.05 m]`).
3. THE wallpaper dressing SHALL confine storm-dampness wear to a single subtle rain-line peel decal immediately flanking the `Bay_Window_Alcove` (`z <= -3.85 m`), keeping the rest of Margaret's walls clean, cared-for, and dry.
4. WHILE `Margaret_Study_Room` is in the Present state (`20:45`), THE `Hearth_Mantel_Wall` Shot (`C2-S05`) SHALL render the oak mantel shelf, framed portrait, and 34-year retirement plaque clearly distinguishable from the adjacent chimney/wall surface, achieving a measured relative-luminance contrast ratio of at least `1.6:1` between `mantelFront` and `adjacentWallpaper` crops at both `1280 × 720` and `1920 × 1080` while room corners remain atmospheric and shadowed.
5. THE `Hearth_Mantel_Wall` (`OBJ_03`) and `Reading_Parlor_Zone` props (chamomile tea mug, knitted throw drape, elementary-school keepsake books, Emily's framed autumn porch portrait) SHALL read as lived-in biographical warmth without gating puzzle progression (`CASE_02_THE_OTHER_END.md` L15).
6. WHEN an independent Reviewer inspects `Same_Angle_Pairs` of `C2-S01`, `C2-S05`, `C2-S07`, and `C2-S09`, THE Reviewer SHALL describe the room as a warm, inhabited retired teacher's home under storm brownout—never as a derelict or haunted ruin.

---

### Requirement 3: 20:45 Spawn Focal Hierarchy, Walk-Strip Clearance, and Grounded Contact

**User Story:** As the investigator pausing just inside the foyer at 20:45, I want my eye drawn straight to the open spiral planner and `$48,500` receipts beside the computer, with a clear, unobstructed walk to inspect them.

#### Acceptance Criteria

1. WHEN the Camera settles at `CASE02_SPAWN_POINT` (`x = -1.10, y = 1.60, z = 2.75, yaw = 180°, pitch = -22°`) in `C2-S01`, THE World SHALL frame `SpiralPlanner3D` (`OBJ_01`) and the `$48,500` receipt slip under `BankersLamp3D`'s warm-emerald desk pool as the primary focal point ahead of `AllInOneMonitor3D` (`OBJ_04`), with `BayWindowAlcove` and `CorkPinboard3D` (`OBJ_06`) visible in peripheral framing; in `C2-S01` at both `1280 × 720` and `1920 × 1080`, the 95th-percentile relative luminance of `monitorScreen` SHALL NOT exceed that of `plannerPool` (`plannerPool.p95 >= monitorScreen.p95`).
2. WHEN the Player holds `KeyW` from `CASE02_SPAWN_POINT` with zero mouse input until the North Study Desk stops movement at `(-1.10, 1.60, -1.35)` (`C2-S02`) and presses `KeyE`, THE Game SHALL target and open `OBJ_01` (`C2S-R4.2`); `100%` of meshes created by this spec SHALL set `raycast={noRaycast}`, and `0` meshes rising above `y = 0.005 m` SHALL intersect the straight-walk corridor `x ∈ [-1.40, -0.80]`, `z ∈ [-1.35, 2.75]`.
3. WHILE `Margaret_Study_Room` is rendered in `ACT1`, `ACT2`, or `ACT3`, THE World SHALL render dual-layer `Contact_Shadows` (`contactShadowTexture` soft outer penumbra + `contactCoreTexture` sharp inner occlusion core) beneath every desk leg, pushed-aside desk chair leg, NW mahogany credenza base, `GrandfatherClock3D` plinth, `WingbackChair3D` legs, pedestal end-table base, and brass floor-lamp base so zero furniture items appear to float in `C2-S01`–`C2-S10`.
4. THE Case02_Art_Pass SHALL shape focal brightness using non-emissive `Light_Pool` decals (`bankersLampPoolTexture`, `floorLampPoolTexture`, `studyShadePoolTexture`) and SHALL keep active WebGL scene lights strictly within `<= 4` `PointLight`s plus `1` `AmbientLight` (and at most `1` budgeted `SpotLight` when `Investigator_Penlight` is toggled `ON`), avoiding shader recompilation spikes.
5. WHEN `Investigator_Penlight` (`KeyF`) is toggled `ON` in `ACT1` (`C2-S12`), THE warm tungsten beam SHALL illuminate `DustMotesInstanced` and reveal surface roughness relief across oak floorboards, walnut clock woodwork, and masonry mortar without washing out `OBJ_04` or `OBJ_01` readability.

---

### Requirement 4: Deterministic 18-Texture Mulberry32 `THREE.DataTexture` PBR Library

**User Story:** As a graphics engineer maintaining zero-network static builds and fast CI runs, I want all 18 Case #02 surface, relief, mask, decal, and screen textures synthesized deterministically in pure TypeScript with zero `CanvasTexture` or embedded text.

#### Acceptance Criteria

1. THE module `src/world/case02/case02Textures.ts` SHALL synthesize all 18 canonical PBR/decal/screen textures plus `phoneDockEdgeGlowTexture` using deterministic 32-bit Mulberry32 PRNG math into `Uint8Array` `RGBAFormat` (`UnsignedByteType`) `THREE.DataTexture` singletons, using zero `HTMLCanvasElement` / `CanvasTexture` calls and zero external image URLs.
2. FOR ANY texture factory in `case02Textures.ts`, calling it twice with identical parameters SHALL return the cached singleton instance, and rebuilding from a clean cache SHALL produce byte-for-byte identical `Uint8Array` texels.
3. THE library SHALL provide matched albedo (`SRGBColorSpace`) and linear roughness/relief/mask (`NoColorSpace`) pairs across the Craftsman palette: (1–2) Honey-Oak Plank Albedo & Woodgrain Roughness (`128 × 128`), (3) Dark Quarter-Sawn Walnut Coffered Beam & Clock Grain (`128 × 128`), (4) Red-Mahogany Credenza Satin Finish (`128 × 128`), (5–6) Crimson & Gold Kashan Woven Carpet Albedo & Fiber Roughness (`256 × 256`), (7) Sage-Botanical William Morris Wallpaper with localized North rain-line peel variant (`192 × 192`), (8) Warm Cream Painted Shaker Wainscot (`128 × 128`), (9–10) Weathered Ohio Red Masonry Fireplace Brick Albedo & Mortar Relief (`192 × 192`), (11) Breathing Charcoal Hearth Ember Mask (`128 × 128`), (12) Natural Weave Linen-Cork Pinboard (`128 × 128`), (13) Wet Storm Bay Window Streak & Autumn Maple-Leaf Decal (`192 × 192`), (14) Sharp-Core + Soft Study Contact Shadow (`64 × 64` / `128 × 128`), (15) Emerald Banker's Lamp & Pleated Floor Lamp Shade Pool Decals (`128 × 128`), and (16–18) the glyph-free `monitorScreenTexture` variants (`desktop2045`, `privacyCurtain1922`, `popupAlert1912` / `calmGuide1914`) plus `phoneDockEdgeGlowTexture` (`64 × 64`).
4. EVERY decal and pool texture (`ClampToEdgeWrapping`) SHALL enforce `alpha === 0` along all four outer border texel rows/columns (`x === 0`, `x === width - 1`, `y === 0`, `y === height - 1`) and set `minFilter = LinearFilter`, `magFilter = LinearFilter`, `generateMipmaps = false` so quad seams never show and software-WebGL CI avoids trilinear mipmap overhead.
5. NO texture in `case02Textures.ts` SHALL rasterize letters, digits, words, or typographic glyphs (`D-1`); all readable words, timestamps (`19:14`, `19:22`), and dollar figures (`$48,500`) remain exclusively in DOM overlays (`C2S-R14.1`).

---

### Requirement 5: Bespoke Curved and Articulated Parametric 3D Props

**User Story:** As a Player exploring Margaret's room, I want silhouettes with authentic 1920s Craftsman curves—carved clockwork, cased emerald glass, tufted upholstery, wire-bound spirals, and sagged investigation yarn—built purely from procedural R3F geometry.

#### Acceptance Criteria

1. THE Case02_Art_Pass SHALL construct all furniture and hero evidence props under `src/world/case02/art/` from parametric Three.js geometries (`LatheGeometry`, `ExtrudeGeometry`, `TubeGeometry` over `CatmullRomCurve3` / custom `Curve`, `CylinderGeometry`, `TorusGeometry`, `BoxGeometry`, `InstancedMesh`) with **zero external `.glb` or `.gltf` model files**.
2. `GrandfatherClock3D` at SW Foyer `[-3.48, 0, 1.90]` (`height = 2.28 m`, facing `+X`) SHALL render a quarter-sawn walnut case with chamfered swan-neck/pediment crown, a glyph-free brass lunar-dial face with 12 radial hour ticks and minute/hour hands (`20:45` in `ACT1`/`ACT2`, `19:12` in `ACT3`), dual suspended brass weights, and an articulated brass bob pendulum behind a transparent beveled glass door (`renderOrder={2}`); `pendulumTheta(t)` SHALL swing smoothly during normal play, hold stationary (`0` angular velocity) whenever `pauseOpen || reduceEffects` is true, and spin backward cleanly during `C2_SCARE_06` (`dial_rewind`) when `reduceEffects` is false.
3. `BankersLamp3D` on the North Study Desk (`[-0.68, 0.75, -2.18]`) SHALL render a stepped spun-brass base (`LatheGeometry`), curved tubular brass stem, brass pull-chain with acorn finial, and curved emerald cased-glass shade (`ExtrudeGeometry` arc profile with warm white inner reflector), dipping its shade glow and `bankersLampPoolTexture` intensity synchronously during `C2_SCARE_02` (*Privacy Curtain Blackout*).
4. `WingbackChair3D` and `EndTableCluster` in the SE `Reading_Parlor_Zone` SHALL render a button-tufted forest-green armchair with extruded curved cheek wings and lathe-turned mahogany legs, a spun-brass floor lamp with pleated cream linen shade, a walnut pedestal table, a ceramic chamomile tea mug on saucer with a subtle rising steam alpha card (frozen/static when `pauseOpen || reduceEffects` is true), and the angled wooden smartphone charging dock (`OBJ_05` at `[1.78, 0.74, 1.82]`).
5. `SpiralPlanner3D` (`OBJ_01` at `[-1.10, 0.80, -2.05]`) SHALL render an open twin-leaf teacher's planner bound by a continuous helical metal wire-O coil (`TubeGeometry`), glyph-free ruled-page tone bands, folded tortoiseshell reading bifocals with translucent lenses, an uncapped brass fountain pen in `20:45` (`ACT1`/`ACT2`) vs capped neatly beside the spine in `19:12` (`ACT3`), and the `$48,500` wire receipt slip resting in foreground at `20:45` while absent at `19:12` (`CASE_02_THE_OTHER_END.md` L40).
6. `CredenzaDossierArt` (`OBJ_02` at `[-3.05, 0.88, -3.60]`) and `HearthMantelArt` (`OBJ_03` at `[3.18, 1.56, -0.30]`) SHALL render gusseted accordion legal folders, sealed bank envelopes, and a brass blotter lamp on the NW credenza, and a corbelled oak mantel, arched brass mesh fire screen, breathing charcoal ember bed (steady under `pauseOpen || reduceEffects`), framed portrait, beveled walnut-brass retirement plaque silhouette, and tambour mantel clock on the East hearth.
7. `CorkPinboard3D` (`OBJ_06` at `[-3.72, 1.52, -0.50]`) SHALL render a carved oak frame, `linenCorkPinboardTexture` backing, 6 evidence index-card planes (`E1`–`E6` revealed progressively via `getCase02CollectedEvidence(state)`), lathe-turned brass pushpins, and **actual 3D sagged catenary `TubeGeometry` yarn threads** in crimson (`#b83238`), amber (`#c98a2e`), and sage-teal (`#2f8f83`) linking evidence zones via `getCase02SolvedHypotheses(state)` and `getCase02PlayedScares(state)`—including a dedicated **tension-snapped recoiling yarn segment** between the dual-article pins that parts cleanly into two drooping ends once `C2_SCARE_05` (*Echo Chamber Yarn Snap*) has fired.
8. `DustMotesInstanced` SHALL render `64` subtle floating dust motes in a single `THREE.InstancedMesh` (`1` draw call), weighted visually inside the `Investigator_Penlight` cone and `BankersLamp3D` pool, and SHALL freeze all per-frame drift (`0` matrix updates) whenever `pauseOpen || reduceEffects` is true.

---

### Requirement 6: 3-Faceted North Storm Bay Window Alcove and Exterior Silhouettes

**User Story:** As a Player looking past Margaret's study desk into the November Ohio gale, I want rain streaks, swaying bare sugar maples, and utility transformer arcs to read convincingly behind wet, leaf-stuck windowpanes.

#### Acceptance Criteria

1. `BayWindowAlcove` SHALL construct a 3-faceted recessed bay alcove centered at `(x = 0.00, z = -4.20)` with a sloped honey-oak window seat/sill, Colonial wood mullions and transom bars, and parted cream sheer curtains on a brass rod.
2. BEHIND the bay glass (`z < -4.24 m`), THE alcove SHALL layer an exterior wet porch soffit, `3` bare autumn sugar-maple tree silhouettes, a softly flickering amber suburban streetlamp bokeh point, a distant utility power-pole transformer silhouette (`z = -4.88 m`), and `110` instanced diagonal storm rain streaks (`InstancedMesh`, `renderOrder={0}`).
3. THE three bay window glass facets SHALL mount `bayWindowStreakLeafTexture` (translucent condensation rivulets + `2` wet autumn sugar-maple leaves clinging to the exterior lower panes) on `MeshLambertMaterial` planes with `transparent={true}`, `depthWrite={false}`, and `renderOrder={2}`—strictly behind the interior mullions and sheer curtains and strictly in front of the `110` rain streaks and exterior silhouettes in `C2-S08` and `C2-S14`.
4. WHEN `C2_SCARE_04` (*Transformer Arc & Chair Reflection Silhouette*) fires (`E5` collected), THE distant transformer silhouette SHALL emit a cold cyan-white illumination pulse across the wet bay glass and cast a momentary high-back chair shadow across the Kashan rug; WHERE `Reduce_Effects` is on, THE flash SHALL be replaced by a single smooth `>= 600 ms` cool-blue ambient swell (`<= 1` peak, `0` strobes).
5. WHILE `pauseOpen || reduceEffects` is true, THE sheer curtain gust sway, maple branch sway, streetlamp flicker, and rain streak motion SHALL hold steady without oscillation (`C2S-R13.4`).

---

### Requirement 7: 24-Inch All-in-One Monitor, Webcam LED, and SE Smartphone Dock

**User Story:** As a Player investigating remote-access fraud, I want the 3D computer monitor, its eerie green webcam light, and the charging phone dock to reflect each intrusion beat clearly without drawing text in WebGL.

#### Acceptance Criteria

1. `AllInOneMonitor3D` (`OBJ_04` at `[-0.15, 1.05, -2.10]`) SHALL render a curved brushed-aluminum stand, ultra-slim dark bezel, low-profile wireless keyboard and mouse, a `MonitorScreenFace` plane (`toneMapped={false}`, `raycast={noRaycast}`), and a dedicated `2.5 mm` **top-bezel green webcam indicator LED mesh** (`name="art-c2-webcam-led"`).
2. WHILE in `ACT1` or `ACT2` (`20:45`), `MonitorScreenFace` SHALL display `desktop2045` (muted dark-slate desktop geometry with a subtle locked-session badge silhouette whose peak luminance keeps `C2-S01` subordinate to `plannerPool`), switching to `privacyCurtain1922` (stark black screen bisected by an eerie horizontal maintenance bar and pale telemetry waveform stripe) while `C2_SCARE_02` or session-log replay is active.
3. WHEN `C2_SCARE_01` (*Phantom Cursor & Webcam LED Blink*) fires on the first flagged DOM anomaly, THE `art-c2-webcam-led` mesh SHALL execute a crisp double-blink (`#2ef27a`) synchronized with the overlay's phantom cursor twitch, or a single smooth `600 ms` gentle glow swell when `Reduce_Effects` is on.
4. WHILE in `ACT3` (`19:12–19:14`), `MonitorScreenFace` SHALL display `popupAlert1912` (hijacked news layout with a dominant crimson modal box and geometric warning triangle) during Beats 1–3 and when `CALL_POPUP` is chosen, and SHALL transition smoothly to `calmGuide1914` (serene cyan/sage official verification layout with shield geometry) in Beat 4 when `BOOKMARKED_SUPPORT` or `CALL_EMILY` is chosen (`CASE_02_THE_OTHER_END.md` L48).
5. WHILE in `ACT1` or `ACT2`, THE SE `EndTableCluster` smartphone dock (`OBJ_05` at `[1.78, 0.74, 1.82]`) SHALL cradle Margaret's portrait-oriented smartphone at a `68°` ergonomic angle with a soft amber-blue notification/charging edge halo (`phoneDockEdgeGlowTexture`) clearly recognizable from `C2-S07` and `C2-S10` (steady opacity under `Reduce_Effects`).
6. BOTH `MonitorScreenFace` and the `OBJ_05` dock edge glow SHALL multiply their `meshBasicMaterial` brightness/opacity every frame by `case02ScreenFollowFactor(coveredMaterial, baseIntensity)` (returning `0` if missing or non-Lambert), guaranteeing that during the `C2_SCARE_06` `cut` blackout (`C2-S13`) neither screen nor dock emits residual light (`D-2`).

---

### Requirement 8: 19:12–19:14 Margaret POV Continuity and Scare Safety

**User Story:** As a Player inhabiting Margaret's chair at 19:12 after investigating at 20:45, I want to recognize the exact same study from her perspective and experience the shift from crimson panic to calm verification safely under Reduce Effects.

#### Acceptance Criteria

1. WHEN `CASE02_SEAT_FRAMINGS` places the Camera at Margaret's seated perspective (`y = 1.18 m` facing North Desk) in `ACT3` Beat 1 (`C2-S14`), THE World SHALL keep at least **four** Present-state surfaces visible in identical position and finish: the honey-oak desk veneer, `BankersLamp3D`, `SpiralPlanner3D`, and `BayWindowAlcove` mullions/curtains (`C2N-R4.2`).
2. DURING the `C2_SCARE_06` `cut` step (`20:45 -> 19:12`), THE `$48,500` receipt slip on the desk SHALL vanish in darkness, the fountain pen beside `SpiralPlanner3D` SHALL revert to its neat pre-call capped rest, `CorkPinboard3D` investigator yarn overlays SHALL remain behind the seated camera out of frame, and `GrandfatherClock3D` plus the hearth mantel clock SHALL settle at `19:12` (`CASE_02_THE_OTHER_END.md` L40).
3. WHILE `Case02RoomLook` shifts from `popupAlert` (amber-crimson screen spill) to `easedCalm` (warm tungsten study fill + `calmGuide1914` screen) after choosing `BOOKMARKED_SUPPORT` or `CALL_EMILY` (`C2-S15` vs `C2-S16`), THE room materials SHALL visibly relax red/amber tension without flashing.
4. ACROSS all states and `C2_SCARE_01`–`C2_SCARE_06` transitions, NO light, screen, LED, or decal in Case #02 SHALL flash more than `3` times in any `1.0 s` rolling window (`visual-direction.md` "Reduce effects"), and WHERE `Reduce_Effects` is on, flash count SHALL be `0` and all motion-based art animations SHALL hold stationary.

---

### Requirement 9: Five Original Narrative and Forensic Vector SVG Illustrations (P1)

**User Story:** As a Player inspecting Margaret's browser, phone photos, fireplace mantel, session logs, and case briefing, I want crisp, original vector illustrations that enrich storytelling and forensic comprehension at any resolution without stereotyping.

#### Acceptance Criteria

1. THE directory `src/ui/case02/art/` SHALL export five pure-React inline vector `<svg>` components with zero external raster files or `<image>` URLs:
   - `OhioDigestPhotoArt.tsx` — suburban Maple Grove autumn main-street & gazebo editorial banner inside the hijacked *Ohio Daily Digest* article (`OBJ_04`).
   - `MargaretEmilyPortraitArt.tsx` — warm autumn porch portrait of fictional Margaret (67) and adult daughter Emily surrounded by sugar-maple leaves, rendered in both `MantelKeepsakeOverlay` (`OBJ_03`) and Smartphone `Photos` (`OBJ_05`).
   - `RetirementPlaqueArt.tsx` — beveled walnut-and-brushed-brass keepsake plaque illustration honoring *"34 Years — Maple Grove Elementary — Margaret Wilson"* (`OBJ_03`), keeping text localized/accessible via props or accompanying DOM caption.
   - `RemotePrivacyDiagramArt.tsx` — clear forensic schematic inside `TimelineSyncComparator` / Session Log (`E4`, `OBJ_04`) illustrating how a remote-support **Privacy Curtain** masks the local victim's monitor black while background file reads (`Retirement_403b.pdf`, `CountyBank_Wire.pdf`) and outgoing bank wires execute.
   - `OhioHouseMapArt.tsx` — clean archival architectural floorplan vignette of the 3-zone Craftsman study, foyer, and bay alcove for `Case02Briefing` and `Case02Board` header context.
2. EVERY component in `src/ui/case02/art/` SHALL render a root `<svg>` with an explicit `viewBox`, `role="img"`, and a required localized `label: string` prop bound to `aria-label={label}` (with internal decorative shapes marked `focusable="false"`).
3. NO SVG component in `src/ui/case02/art/` SHALL contain hardcoded static HTML/SVG `id="..."` attributes (using inline gradients/paint or `React.useId()` only where an SVG `<defs>` reference is essential) nor `data-testid` / `data-evidence` on internal nodes, ensuring multiple simultaneous mounts (`MargaretEmilyPortraitArt`) never produce duplicate DOM IDs.
4. ALL fictional human depictions (`MargaretEmilyPortraitArt`) SHALL be original stylized vector artwork created for this repository, resembling zero real individuals and zero characters from external games, and `RemotePrivacyDiagramArt` SHALL depict network endpoints purely as abstract device/terminal nodes with zero geographic flags or ethnic/national imagery (`R1.5`).
5. EVERY internal browser/forensic screen hosting `OhioDigestPhotoArt` or `RemotePrivacyDiagramArt` SHALL preserve its visible DOM `"Simulated dossier material"` / `"Tư liệu mô phỏng"` badge uncovered (`CASE_02_THE_OTHER_END.md` L26).

---

### Requirement 10: Readable Evidence Text, Bilingual Parity, Focus Safety, and HUD Integrity

**User Story:** As a Player reading evidence in English or Vietnamese, I want every clue, caption, and focus ring to stay razor-sharp and unobstructed at both 720p and 1080p.

#### Acceptance Criteria

1. THE UI SHALL render all `Evidence_Text` on screens touched by this spec as real DOM text of at least `16 CSS px` with WCAG relative-luminance contrast `>= 4.5:1` (`>= 7.0:1` on primary notebook/debrief body copy), never occluded by SVG art, vignettes, or 3D canvas layers at `1280 × 720` and `1920 × 1080`.
2. THE UI SHALL preserve full Vietnamese diacritics (`ắ, ệ, ỗ, ư, đ`, etc.) without clipping or horizontal overflow in both `EN` and `VI` across all five SVG-integrated overlays (`C2-S17`–`C2-S20`).
3. WHILE any interactive control on an overlay has keyboard focus, THE focus ring SHALL remain `100%` visible and uncovered by any `Dossier_SVG_Illustration` or atmospheric border effect.
4. THE Case02_Art_Pass SHALL NOT alter shared Case #01 HUD, `StartMenu`, `CaseSelect`, or `PauseMenu` styling, and SHALL verify in `C2-S01`, `C2-S17`, and `C2-S20` that `Case02Hud` (`data-compact` at `720p` when overlays open) exhibits zero overlap, cut text, or off-screen buttons.

---

### Requirement 11: Static Build Hygiene and Non-Destructive `CREDITS.md` Provenance

**User Story:** As an open-source maintainer, I want zero runtime network fetches and complete attribution in `CREDITS.md` without losing a single Case #01 credit line.

#### Acceptance Criteria

1. THE Static_Build (`npm run build`) SHALL bundle every Case #02 texture, 3D geometry module, and SVG illustration statically with **zero play-time network requests** to external origins (`eslint.config.js` `noRemoteBoundary`, `tests/e2e/helpers/network.ts`).
2. THE Case02_Art_Pass SHALL append a dedicated `## Case #02: The Other End — Procedural 3D & Vector Art` section to `src/world/assets/CREDITS.md` listing `src/world/case02/case02Textures.ts`, `src/world/case02/art/*.ts(x)`, and `src/ui/case02/art/*.tsx` as original project works, while keeping the third-party external-asset table free of unlicensed files.
3. UPDATING `src/world/assets/CREDITS.md` SHALL be strictly **append-only** with respect to Case #01: all `15` verified Case #01 module/asset names audited by `case-01-environment-art` (`lightPools.ts`, `laptopScreens.ts`, `LaptopScreenFace.tsx`, `RoomArchitectureArt.tsx`, `PresentArtProps.tsx`, `FlashbackArtProps.tsx`, `cues.ts`, `webAudioPort.ts`, `ExpertPhotoArt.tsx`, `OfficerPhotoArt.tsx`, `FamilyPhotoArt.tsx`, `expert-quang.webp`, `officer-hung.webp`, `family-lan-minh.webp`, `PlusJakartaSans-Variable.ttf`) SHALL remain intact line-for-line.

---

### Requirement 12: Headless 20-Shot Verification, `virtualPointerLock.ts`, and WebGL Budgets

**User Story:** As a QA Reviewer on Windows and CI, I want deterministic 20-shot Same-Angle-Pair captures and WebGL `perfProbe` measurements that never hijack the host OS mouse cursor.

#### Acceptance Criteria

1. THE opt-in capture journey (`tests/e2e/case02-art/case02Capture.spec.ts`, enabled via `CASE02_ART_CAPTURE=1`) SHALL capture all 20 Shots (`C2-S01`..`C2-S20`) of `design.md` at `1280 × 720` and `1920 × 1080` into `${ART_OUT_DIR}/case02-<sha>/<shot>-<width>x<height>.png` alongside SHA-256 digests and measured crop luminance JSON summaries.
2. ALL Playwright runs for `case-02-environment-art` (`case02Capture.spec.ts` and `case02Perf.spec.ts`) SHALL execute **strictly in headless Chromium** (`--project=chromium-headless`, `headless: true`) using `tests/e2e/helpers/virtualPointerLock.ts` (`page.addInitScript`) to drive production `AppPointerLockPort`, and SHALL NEVER pass `--headed`, set `headless: false`, or acquire native OS Win32 cursor lock.
3. THE WebGL performance probe (`case02Perf.spec.ts`, enabled via `CASE02_ART_PERF=1`, reusing `perfProbe.ts` instrumentation) SHALL sample settled 3D Shots (`60` warmup frames discarded, `600` frames recorded × `3` repeats) and enforce per-frame budgets of **`drawCalls <= 165`**, **`triangles <= 45,000`**, **`programsLinked <= 28`** cumulative (`<= +3` vs unstyled room base), and **`<= 4` `PointLight`s + `1` `AmbientLight`**.
4. ON a hardware GPU `Capture_Machine`, each art task's `after` run SHALL satisfy `p95` frame-time regression `<= +10%` (or `<= +2 × spreadMs`), draw-call growth `<= +15%` against budget, triangle growth `<= +25%` against budget, and total `dist/assets` JS + CSS gzip bundle growth **`<= +35 kB`** across the entire Case #02 art pass (`P0 + P1`).
5. IF any decorative detail exceeds a `design.md` budget or fails its `Same_Angle_Pair` visual keep criterion, THEN THE implementing task SHALL drop or simplify that detail (e.g., merging static trim draw calls) and log the before/after numbers in `.kiro/specs/case-02-environment-art/capture-log.md`.
6. ZERO files under `tests/e2e/case02-art/**` SHALL call `waitForTimeout`; every wait SHALL synchronize on `requestAnimationFrame`, `data-camera` stillness, `page.clock`, or observable DOM state.

---

## Delivery Priorities

| Priority | Requirements | Deliverables & Exit Evidence |
|---|---|---|
| **P0** | `R1`–`R8`, `R10`–`R12` | `case02Textures.ts` (18 PBR/decal/screen `DataTexture`s), `case02ArtMath.ts`, all 10 parametric 3D art components in `src/world/case02/art/`, `20:45` + `19:12` scene/scare wiring, headless `C2-S01`..`C2-S16` + `C2-S20` pairs at `720p` & `1080p`, WebGL `perfProbe` <= `165` draw calls / `45,000` tris |
| **P1** | `R9` (plus `R10`–`R12` overlay checks) | All 5 vector `<svg>` components in `src/ui/case02/art/`, overlay wiring (`OBJ_02`/`OBJ_03`/`OBJ_04`/`OBJ_05`/Briefing/Board), headless `C2-S17`..`C2-S19` pairs in EN & VI, accessibility & zero-duplicate-ID tests green |

---

## Requirement-to-Property & Shot Traceability Matrix

| Requirement | Summary | Correctness Properties | Verification Shots (`720p` & `1080p`) |
|---|---|---|---|
| **R1 (`R1.1`–`R1.6`)** | Scope, Case #01 isolation, selector purity, non-gore/non-stereotype rules | `Property 4`, `Property 8` | `C2-S01`, `C2-S14`, `C2-S17` |
| **R2 (`R2.1`–`R2.6`)** | 1920s Craftsman 3-zone warmth, North-only peel, `>= 1.6:1` hearth contrast | `Property 3` | `C2-S01`, `C2-S05`, `C2-S07`, `C2-S08`, `C2-S09` |
| **R3 (`R3.1`–`R3.5`)** | `C2-S01` planner focal lead, `KeyW` walk strip, contact shadows, `<= 4` `PointLight`s | `Property 3`, `Property 4`, `Property 10` | `C2-S01`, `C2-S02`, `C2-S03`, `C2-S12` |
| **R4 (`R4.1`–`R4.5`)** | 18 deterministic Mulberry32 `DataTexture`s, `alpha=0` borders, zero 3D glyphs | `Property 1` | `C2-S01`–`C2-S10`, `C2-S14`–`C2-S16` |
| **R5 (`R5.1`–`R5.8`)** | Parametric curved 3D props, clock pendulum, banker's lamp, catenary yarn, motes | `Property 4`, `Property 5`, `Property 6`, `Property 10` | `C2-S02`, `C2-S03`, `C2-S05`–`C2-S12` |
| **R6 (`R6.1`–`R6.5`)** | 3-faceted storm bay alcove, `110` rain streaks, `renderOrder={2}` leaf glass, `C2_SCARE_04` | `Property 5`, `Property 10` | `C2-S08`, `C2-S14` |
| **R7 (`R7.1`–`R7.6`)** | 24" All-in-One monitor, webcam LED (`C2_SCARE_01`), `OBJ_05` dock, blackout follow | `Property 2`, `Property 5` | `C2-S04`, `C2-S10`, `C2-S11`, `C2-S13`–`C2-S16` |
| **R8 (`R8.1`–`R8.4`)** | `19:12` seated POV continuity, `$48,500` receipt vanish, `<= 3 Hz` flash & Reduce Effects | `Property 2`, `Property 5` | `C2-S13`–`C2-S16` |
| **R9 (`R9.1`–`R9.5`)** | 5 pure TSX vector SVGs, accessibility `role="img"`, zero duplicate IDs, badges kept | `Property 7` | `C2-S17`–`C2-S19` |
| **R10 (`R10.1`–`R10.4`)** | `>= 16 px` DOM text, `>= 4.5:1` contrast, `VI` diacritics, focus safety, `Case02Hud` | `Property 7` | `C2-S01`, `C2-S17`–`C2-S20` |
| **R11 (`R11.1`–`R11.3`)** | Static bundle purity (`0` runtime fetches) & non-destructive `CREDITS.md` superset | `Property 8`, `Property 9` | Build & `CREDITS.md` audit |
| **R12 (`R12.1`–`R12.6`)** | Headless `virtualPointerLock.ts` 20-shot suite, `perfProbe` `<= 165` draws / `45k` tris | `Property 3`, `Property 10` | `C2-S01`–`C2-S20` |

---

## Criteria Awaiting a Human Look on a Real Monitor

Headless Playwright gathers deterministic `Same_Angle_Pairs` and pixel luminance metrics; a human Reviewer inspects the captured PNG pairs on a calibrated desktop monitor to sign off:

- **R2.1 & R2.6 (`C2-S01`, `C2-S05`, `C2-S07`, `C2-S09`):** Reads unmistakably as a warm, dignified 1920s Ohio retired teacher's home experiencing a storm brownout—never an abandoned or gore-horror house.
- **R3.1 (`C2-S01`):** From spawn, the open spiral planner and `$48,500` receipt pool draw the eye first before the 24-inch monitor (`plannerPool.p95 >= monitorScreen.p95` verified automatically; visual focal hierarchy confirmed by human eye).
- **R3.3 (`C2-S01`–`C2-S10`):** Desk, chair, credenza, grandfather clock, wingback chair, pedestal table, and floor lamp appear firmly grounded on oak planks and the Kashan rug.
- **R5.2 & R5.7 (`C2-S09`, `C2-S11`):** Grandfather clock bevelled glass/pendulum and West-wall 3D sagged catenary yarn (plus snapped `H3` strand) read with crisp dimensional depth.
- **R6.3 (`C2-S08`, `C2-S14`):** Diagonal storm rain, bare maples, and transformer silhouette read behind wet leaf-clung bay glass, with interior mullions and sheer curtains in front.
- **R7.2 & R7.4 (`C2-S04`, `C2-S14`–`C2-S16`):** Glyph-free monitor textures communicate *20:45 locked desktop*, *19:22 black privacy curtain*, *19:12 crimson popup lockup*, and *19:14 calm official guide* at a glance.
- **R9.1 & R9.4 (`C2-S17`–`C2-S19`):** All five vector SVG illustrations read cleanly at `720p` and `1080p` with warm humanity and zero stereotyping.

---

## Decisions Made in This Document

- **D-1 (Zero 3D Glyphs):** Every 3D `DataTexture`—including `GrandfatherClock3D` dial ticks, `SpiralPlanner3D` pages, `CorkPinboard3D` index cards, and `AllInOneMonitor3D` screens—uses pure geometric iconography and tonal bands with zero letters or digits. This preserves `VI`/`EN` locale neutrality without duplicating textures and honors `visual-direction.md`.
- **D-2 (Shade & Follow, Never Self-Lit Leak):** Desk/floor pools use alpha-darkening shade decals, and emissive device faces (`MonitorScreenFace`, `PhoneDockGlow`) multiply brightness by `case02ScreenFollowFactor` against the underlying scene material so `C2_SCARE_06` `cut` takes the entire room dark in a single frame.
- **D-3 (Parametric Curves Over `.glb` Binaries):** Craftsman silhouettes (swan-neck clock pediment, cased emerald lamp shade, tufted wingback cheeks, wire-O spiral coils, sagged catenary yarn) are generated via `LatheGeometry`, `ExtrudeGeometry`, and `TubeGeometry`, achieving bespoke curvature at `< 20 kB` gzipped code and `0` external asset fetches.
- **D-4 (Pure Inline TSX Vector SVGs for P1):** Unlike Case #01's 2.5× raster magnifier anomalies, Case #02's forensic tools inspect live DOM trees, session timelines, and text diffs; crisp inline `<svg>` components scale losslessly across `720p`, `1080p`, and DPI zoom with zero `.webp` payload overhead.
- **D-5 (Strictly Headless `virtualPointerLock.ts`):** Native browser `requestPointerLock()` in headed Chromium on Windows steals the user's physical OS mouse cursor. All E2E and capture specs run headless with `virtualPointerLock.ts` driving `AppPointerLockPort`.

---

## Resolved Constraints & Cross-Spec Notes

- **OQ-1 (Light Budget vs `Investigator_Penlight`):** `MargaretStudyRoom` budgets at most `4` active `PointLight`s + `1` `AmbientLight` (`desk-banker-key`, `parlor-floor-warm`, `hearth-ember-fill`, `bay-storm-key`) plus `1` optional `SpotLight` mounted/enabled cleanly inside `InvestigatorPenlightRig` (`distance = 6.2 m`, `castShadow = false`), verified within `programsLinked <= 28`.
- **OQ-2 (Bay Window Exterior Recession):** Walk collision stays strictly at `z = -4.20 m` (`CASE02_ROOM_BOUNDS.minZ` in `case-02-investigation-study`), while visual bay window sill/glass/exterior rain recess to `z ∈ [-4.95, -4.14]` outside the walk boundary—requiring zero changes to `CASE02_COLLISION_SET`.
- **OQ-3 (`CREDITS.md` Shared File Coordination):** `src/world/assets/CREDITS.md` is edited solely in task `C2A-M3 / 3.3` via an append-only Case #02 section verified by an automated superset test (`Property 9`).
