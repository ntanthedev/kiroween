# Design Document — `case-02-environment-art`

## Overview

`case-02-environment-art` translates the visual, atmospheric, and forensic requirements of **"Case #02: The Other End"** (*Hồ sơ #02 — Đầu dây bên kia*) into deterministic TypeScript modules: an **18-texture Mulberry32 `THREE.DataTexture` PBR palette** (`src/world/case02/case02Textures.ts`), **10 curved and articulated parametric React Three Fiber prop assemblies** (`src/world/case02/art/`), **5 original narrative and forensic vector SVG illustrations** (`src/ui/case02/art/`), and a **strictly headless 20-shot capture and WebGL `perfProbe` verification suite** (`tests/e2e/case02-art/`).

Four architectural pillars govern every file in this spec:

1. **Sanctuary Invaded (Psychological Cyber-Intrusion Contrast).** Margaret Wilson's `7.6 m × 8.4 m × 3.05 m` 1920s Ohio Craftsman Study-Parlor radiates lived-in warmth, care, and 34 years of teaching dignity—quarter-sawn walnut coffered beams, honey-oak planks, crimson Kashan wool rug, sage William Morris wallpaper, chamomile tea, and a porch portrait with Emily. Against that warm domestic timber, the clinical markers of remote intrusion—a double-blinking green webcam LED (`C2_SCARE_01`), a pitch-black Privacy Curtain maintenance bar (`C2_SCARE_02`), a cyan-white utility transformer arc (`C2_SCARE_04`), and a tension-snapped catenary yarn strand (`C2_SCARE_05`)—read with unsettling clarity without gore, corpses, or ruin decay (`R1.4`, `R2.6`).
2. **100% Procedural Curvature & PBR Relief (Zero `.glb`, Zero `CanvasTexture`, Zero 3D Glyphs).** Every surface map is synthesized deterministically via 32-bit Mulberry32 math into cached `THREE.DataTexture` singletons (`R4.1`–`R4.5`), and every period silhouette—chamfered clock crown, cased-emerald glass shade, button-tufted wingback cheeks, helical planner wire-O coils, and sagged catenary yarn—is built from parametric `LatheGeometry`, `ExtrudeGeometry`, `TubeGeometry`, and `InstancedMesh` (`R5.1`, `D-3`).
3. **Shade & Follow, Never Self-Lit Leak.** Desk and floor `Light_Pools` darken outward with alpha rather than emitting light, and glowing device planes (`MonitorScreenFace`, `PhoneDockGlow`) multiply their frame brightness by `case02ScreenFollowFactor(material, base)` (`R7.6`, `D-2`), ensuring the `C2_SCARE_06` `cut` blackout (`20:45 -> 19:12`) takes the entire room pitch-dark in one frame.
4. **Strict Case #01 & ESLint Boundary Isolation.** Case #01's `src/world/{room,art,flashback}/**` and `src/ui/overlays/**` are never touched (`R1.1`). All Case #02 art obeys `eslint.config.js` (`worldBoundary`, `uiBoundary`, `noRemoteBoundary`) and `src/ui/selectors-only.test.ts` (zero `.run` property access, `R1.3`).

```mermaid
flowchart TD
  subgraph EngineAndContracts["Pure Engine & Contracts (Read-Only Selectors)"]
    E["src/engine/case02 (Selectors & Scare Events)"]
    IC["src/interaction (Case02PresentationContract & case02PenlightState)"]
    L["src/world/case02/case02Layout.ts (7.6x8.4x3.05m Bounds & Anchors)"]
  end

  subgraph WorldArt["src/world/case02/ (Zero ui/app/cases/locales Imports)"]
    TX["case02Textures.ts (18 Mulberry32 DataTextures)"]
    AM["art/case02ArtMath.ts (Pure Pendulum, Catenary, Dip & Mote Math)"]
    RA["art/CraftsmanRoomArt.tsx + BayWindowAlcove.tsx"]
    PA["art/{GrandfatherClock3D,BankersLamp3D,WingbackChair3D,EndTableCluster}.tsx"]
    EA["art/{SpiralPlanner3D,CredenzaDossierArt,HearthMantelArt,AllInOneMonitor3D,CorkPinboard3D,DustMotesInstanced}.tsx"]
  end

  subgraph UIArt["src/ui/case02/art/ (Zero world/app Imports)"]
    SVG["5 Inline Vector TSX SVGs (OhioDigest, Portrait, Plaque, PrivacyDiagram, HouseMap)"]
  end

  subgraph HeadlessQA["tests/e2e/case02-art/ (Headless + virtualPointerLock.ts)"]
    SH["case02Shots.ts (C2-S01..C2-S20 + Crop Boxes)"]
    CAP["case02Capture.spec.ts + case02Perf.spec.ts (perfProbe)"]
  end

  E --> EA
  IC --> PA
  IC --> EA
  L --> RA
  L --> PA
  L --> EA
  TX --> RA
  TX --> PA
  TX --> EA
  AM --> PA
  AM --> EA
  SH --> CAP
```

---

## 1. Deterministic 18-Texture Mulberry32 `THREE.DataTexture` PBR Library

### 1.1 Palette & Technical Specification (`src/world/case02/case02Textures.ts`)

Every texture is allocated once in a module-private `Map<string, DataTexture>` cache, populated synchronously from a seeded Mulberry32 PRNG (`createCase02Prng(seed)`), and flagged `needsUpdate = true`. Albedo, decal, and screen maps use `SRGBColorSpace`; roughness and mortar-relief maps use `NoColorSpace` (`R4.3`). Decal/pool maps enforce `alpha === 0` on all 4 outer border edges (`x = 0`, `x = W - 1`, `y = 0`, `y = H - 1`) with `ClampToEdgeWrapping`, `LinearFilter`, and `generateMipmaps = false` (`R4.4`).

| ID | Exported Factory | Size | ColorSpace | Wrap / Filter | Seed | Chromaticity & Procedural Synthesis Recipe | Target Surface(s) |
|---|---|---|---|---|---|---|---|
| **T-01** | `honeyOakAlbedoTexture()` | `128×128` | `SRGB` | `Repeat`, mipmaps | `0xc2010a41` | Warm quartered honey-oak planks (`#9c6b3b`..`#be8a52`), staggered 4-board butt joints, medullary ray flecks, subtle darker traffic path | Study-Parlor & Foyer floor, Desk top, Bay window seat |
| **T-02** | `honeyOakRoughnessTexture()` | `128×128` | `NoColorSpace` | `Repeat`, `Linear` | `0xc2020a42` | Matched linear roughness (`0.38` satin wax plank center -> `0.86` matte bevel seams & grain pores) | `roughnessMap` paired with `T-01` |
| **T-03** | `quarterSawnWalnutTexture()` | `128×128` | `SRGB` | `Repeat`, mipmaps | `0xc2038a17` | Deep chocolate American walnut (`#3b2416`..`#593822`) with tight cathedral figure and dark oil-rubbed molding shadow | Coffered ceiling beams, `GrandfatherClock3D`, Bookcases, Pedestal table |
| **T-04** | `redMahoganySatinTexture()` | `128×128` | `SRGB` | `Repeat`, mipmaps | `0xc2049a60` | Rich reddish-brown ribbon mahogany (`#5e231c`..`#82352a`) with fine ribbon stripe and satin polish | NW Credenza (`OBJ_02`), `WingbackChair3D` turned legs |
| **T-05** | `kashanCarpetAlbedoTexture()` | `256×256` | `SRGB` | `Clamp`, mipmaps | `0xc205ca5a` | Symmetrical crimson (`#7d1e26`), antique gold (`#c49a45`), and navy-indigo (`#1d293d`) Kashan floral medallion, guard borders, subtle footpath wear | Center Study-Parlor rug (`y = 0.0022 m`) |
| **T-06** | `kashanCarpetRoughnessTexture()` | `256×256` | `NoColorSpace` | `Clamp`, `Linear` | `0xc206fb34` | High-roughness woven wool pile knot grid (`0.78`–`0.95`) catching warm floor-lamp grazing light | `roughnessMap` paired with `T-05` |
| **T-07** | `williamMorrisWallpaperTexture(mode)` | `192×192` | `SRGB` | `Repeat`, mipmaps | `0xc207b07a` | Muted sage-celadon ground (`#6d7d6e`) with intertwined olive/ochre botanical willow leaves (`#8c9678`, `#b5a476`); `'northRainLine'` adds localized top-edge storm dampness curl (`R2.3`) | Upper room walls (`y ∈ [0.92, 2.81 m]`) |
| **T-08** | `shakerWainscotCreamTexture()` | `128×128` | `SRGB` | `Repeat`, `Linear` | `0xc2085a4e` | Warm ivory-cream painted wood enamel (`#dfd6c3`..`#cfc3ac`) with subtle vertical brush grain and recessed panel shadow rules | Shaker wainscot (`y ∈ [0, 0.92 m]`), Door casing, Bay mullions |
| **T-09** | `fireplaceBrickAlbedoTexture()` | `192×192` | `SRGB` | `Repeat`, mipmaps | `0xc209b41c` | Running-bond weathered Ohio red clay bricks (`#8d3a2c`..`#a84b39`), sandy lime mortar (`#bfb39c`), subtle arch soot gradient | East Fireplace chimney breast & firebox (`OBJ_03`) |
| **T-10** | `fireplaceMortarReliefTexture()` | `192×192` | `NoColorSpace` | `Repeat`, `Linear` | `0xc210907a` | Recessed mortar channels (`0.18` depth) vs rough fired-clay brick faces (`0.72`–`0.92`) | `bumpMap` / `roughnessMap` paired with `T-09` |
| **T-11** | `hearthEmberMaskTexture()` | `128×128` | `SRGB` | `Clamp`, `Linear` | `0xc211e9be` | Cracked charcoal log ash (`#1a1716`) with glowing amber-orange fissure veins (`#f26b1d`..`#ffb347`), `alpha = 0` outer rim | Hearth firebox ember bed (`OBJ_03`) |
| **T-12** | `linenCorkPinboardTexture()` | `128×128` | `SRGB` | `Repeat`, `Linear` | `0xc212c04b` | Warm oatmeal cross-weave linen laminated over granulated cork speckles (`#b39874`..`#c8af8c`), zero glyphs | `CorkPinboard3D` (`OBJ_06`) backing |
| **T-13** | `bayWindowStreakLeafTexture()` | `192×192` | `SRGB` | `Clamp`, `Linear` | `0xc2131eaf` | Translucent misted glass (`alpha <= 205`), 28 curved wind-slanted raindrop rivulets with specular beads, amber streetlamp bokeh, and **2 wet russet sugar-maple leaf silhouettes** clinging near lower sash | `BayWindowAlcove` 3 glass facets (`renderOrder={2}`) |
| **T-14** | `studyContactShadowTexture()` & `studyContactCoreTexture()` | `128×128` & `64×64` | `SRGB` | `Clamp`, `Linear` | `0xc2145ad0` `0xc214c04e` | Soft Gaussian umber-black penumbra (`128²`) paired with tight crisp leg/plinth core (`64²`); strict `alpha = 0` outer border | Under all 10 furniture pieces & tabletop hero props (`R3.3`) |
| **T-15** | `bankersLampPoolTexture()` & `floorLampPoolTexture()` | `128×128` | `SRGB` | `Clamp`, `Linear` | `0xc215ba9c` `0xc215f100` | Shade-outward desk decal leaving warm-emerald lit focal oval around `OBJ_01` (`bankers`), plus warm circular parlor pool (`floor`); `alpha = 0` center/outer seam | Study desk top (`C2-S01` hierarchy) & SE Parlor floor |
| **T-16** | `monitorScreenTexture('desktop2045', aspect)` | `256×160` | `SRGB` | `Clamp`, mipmaps | `0xc2162045` | Muted slate-indigo OS wallpaper (`#121926`), taskbar silhouette, subdued amber lock-card geometry; peak luma capped `<= 0.28` (`R3.1`) | `AllInOneMonitor3D` (`OBJ_04`) in `20:45` Present |
| **T-17** | `monitorScreenTexture('privacyCurtain1922', aspect)` | `256×160` | `SRGB` | `Clamp`, mipmaps | `0xc2171922` | Pitch-black screen (`#050608`) bisected by cold slate maintenance ribbon, pale cyan waveform stripe, and active outbound progress bar (zero glyphs) | `AllInOneMonitor3D` during `C2_SCARE_02` / `19:22` replay |
| **T-18** | `monitorScreenTexture('popupAlert1912' \| 'calmGuide1914', aspect)` + `phoneDockEdgeGlowTexture()` | `256×160` & `64×64` | `SRGB` | `Clamp`, mipmaps / `Linear` | `0xc2181912` `0xc2181914` `0xc219d0c4` | `popupAlert1912`: hijacked cream news columns covered by pulsing crimson modal + geometric warning triangle; `calmGuide1914`: serene cyan/sage official verification layout + geometric shield; `phoneDockEdgeGlowTexture`: soft radial charging/notification halo (`alpha = 0` border) | `AllInOneMonitor3D` in `ACT3` (`19:12` -> `19:14`) & `OBJ_05` Dock |

### 1.2 Module Contract (`src/world/case02/case02Textures.ts`)

```ts
import type { DataTexture, Material, Wrapping } from 'three';

export type MonitorScreenKind =
  | 'desktop2045'
  | 'privacyCurtain1922'
  | 'popupAlert1912'
  | 'calmGuide1914';

export type WallpaperVariant = 'clean' | 'northRainLine';

export const CASE02_SCREEN_TEXTURE_HEIGHT = 160;
export const CASE02_DEFAULT_SCREEN_ASPECT = 16 / 10; // 256 x 160 texels

export function createCase02Prng(seed: number): () => number;
export function withCase02Repeat(base: DataTexture, repeatX: number, repeatY: number, wrap?: Wrapping): DataTexture;

export function honeyOakAlbedoTexture(): DataTexture;
export function honeyOakRoughnessTexture(): DataTexture;
export function quarterSawnWalnutTexture(): DataTexture;
export function redMahoganySatinTexture(): DataTexture;
export function kashanCarpetAlbedoTexture(): DataTexture;
export function kashanCarpetRoughnessTexture(): DataTexture;
export function williamMorrisWallpaperTexture(variant?: WallpaperVariant): DataTexture;
export function shakerWainscotCreamTexture(): DataTexture;
export function fireplaceBrickAlbedoTexture(): DataTexture;
export function fireplaceMortarReliefTexture(): DataTexture;
export function hearthEmberMaskTexture(): DataTexture;
export function linenCorkPinboardTexture(): DataTexture;
export function bayWindowStreakLeafTexture(): DataTexture;
export function studyContactShadowTexture(): DataTexture;
export function studyContactCoreTexture(): DataTexture;
export function bankersLampPoolTexture(): DataTexture;
export function floorLampPoolTexture(): DataTexture;
export function phoneDockEdgeGlowTexture(): DataTexture;

export function monitorScreenTexture(kind: MonitorScreenKind, aspect?: number): DataTexture;
export function monitorScreenPeakLuma(kind: MonitorScreenKind): number;
export function case02ScreenFollowFactor(
  material: Material | readonly Material[] | undefined | null,
  baseIntensity: number,
): number;

/** Returns all canonical singleton textures for deterministic unit & property verification. */
export function getAllCase02Textures(): readonly DataTexture[];
```

---

## 2. Bespoke Curved & Articulated Parametric 3D Props (`src/world/case02/art/`)

### 2.1 Pure Art-Math Module (`src/world/case02/art/case02ArtMath.ts`)

To test every motion curve, scare reaction, and `pauseOpen` / `reduceEffects` invariant in Node without a WebGL context (`tech.md`), all time-varying formulas live in `src/world/case02/art/case02ArtMath.ts`:

```ts
export type Vec3Tuple = readonly [number, number, number];

export type PendulumParams = {
  readonly elapsedSec: number;
  readonly pauseOpen: boolean;
  readonly reduceEffects: boolean;
  readonly rewindSpinActive: boolean; // true during C2_SCARE_06 `dial_rewind`
};

/**
 * Returns pendulum swing angle in radians:
 * - `0` when `reduceEffects` is true (motionless vertical rest)
 * - holds last angle (`0` delta) when `pauseOpen` is true
 * - smooth 0.5 Hz sinusoidal swing (`±0.11 rad`) in normal play
 * - rapid reverse angular sweep when `rewindSpinActive && !reduceEffects`
 */
export function pendulumTheta(params: PendulumParams, heldAngleRad?: number): number;

/** Returns [hourAngleRad, minuteAngleRad] for 12-hour clock faces (20:45 -> 19:12). */
export function clockHandAngles(totalMinutes: number): readonly [number, number];

/**
 * Computes `segments + 1` 3D points along a gravity-sagged catenary curve
 * between pin `from` and pin `to`: y(t) = lerp(from.y, to.y, t) - sagMeters * 4 * t * (1 - t).
 */
export function catenaryYarnPoints(
  from: Vec3Tuple,
  to: Vec3Tuple,
  sagMeters: number,
  segments?: number,
): readonly Vec3Tuple[];

/**
 * Computes the two recoiled, downward-drooping half-strands after `C2_SCARE_05`
 * snaps the single-source yarn link between the two article pins on `CorkPinboard3D`.
 */
export function snappedYarnHalves(
  from: Vec3Tuple,
  to: Vec3Tuple,
  snapProgress01: number,
): { readonly leftStrand: readonly Vec3Tuple[]; readonly rightStrand: readonly Vec3Tuple[] };

/** Banker's lamp intensity multiplier in [0.18, 1.0] during `C2_SCARE_02` brownout dip (<= 2 dips, never > 3 Hz). */
export function bankersLampDipFactor(scareElapsedMs: number | null, reduceEffects: boolean): number;

/** Webcam green LED intensity in [0, 1] during `C2_SCARE_01` (crisp double-blink vs smooth single swell). */
export function webcamLedIntensity(scareElapsedMs: number | null, reduceEffects: boolean): number;

/** Deterministic drift offset for mote `index` in [0..63]; returns [0,0,0] when `pauseOpen || reduceEffects`. */
export function dustMoteOffset(index: number, elapsedSec: number, frozen: boolean): Vec3Tuple;
```

### 2.2 Parametric Prop Asset & Triangle/Draw-Call Budget Table (`C2-A01`–`C2-A11`)

Every mesh across all 11 components sets `raycast={noRaycast}` (`const noRaycast = (): void => undefined`) so `Case02Targeting` raycasts exclusively against `CASE02_OCCLUDERS` (`R3.2`). Static wooden moldings of the same material are merged or grouped efficiently so total settled scene draw calls remain **`~138` (`<= 165` ceiling)** and total triangles remain **`~29,400` (`<= 45,000` ceiling)**.

| Asset ID | Component (`src/world/case02/art/`) | World Position `(x, y, z)` | Parametric Geometry Primitives | Present (`20:45`) vs POV (`19:12–19:14`) & Scare Hook | Est. Draw Calls | Est. Triangles |
|---|---|---|---|---|---|---|
| **C2-A01** | `CraftsmanRoomArt.tsx` | Room shell `[-3.8..3.8, 0..3.05, -4.2..4.2]` | Oak floor plane, Kashan rug + fringe, Shaker wainscot, William Morris walls + North rain-line peel decal, 5 walnut coffered ceiling beams, SW entry door & hall tree, NW/SW bookcases, dual contact shadows | Shared across `ACT1`–`ACT4`; floor/desk shade pools follow room lights | `34` | `3,800` |
| **C2-A02** | `BayWindowAlcove.tsx` | `(0.00, 0.00, -4.20)` (`z` recessed to `-4.95`) | 3-faceted sloped oak seat, mullions, parted sheer curtains (`Extrude` wave pleats), wet porch soffit, `3` bare maple silhouettes, amber streetlamp, power-pole transformer, `110` instanced rain streaks, `renderOrder={2}` leaf-streak glass | Transformer arcs cyan-white on `C2_SCARE_04`; gust sway freezes on `pauseOpen \|\| reduceEffects` | `18` | `4,200` |
| **C2-A03** | `GrandfatherClock3D.tsx` | `[-3.48, 0.00, 1.90]` (SW Foyer, faces `+X`) | `2.28 m` walnut case, `ExtrudeGeometry` swan-neck pediment crown, `LatheGeometry` finial & dual brass weights, glyph-free 12-tick lunar dial, beveled glass door (`renderOrder={2}`), brass bob pendulum | Hands at `20:45` (`ACT1`/`ACT2`), spin backward on `C2_SCARE_06` to `19:12` (`ACT3`); pendulum freezes on `pauseOpen \|\| reduceEffects` | `14` | `3,600` |
| **C2-A04** | `BankersLamp3D.tsx` | `[-0.68, 0.75, -2.18]` (North Study Desk) | `LatheGeometry` stepped spun-brass base, curved `TubeGeometry` brass arm, curved emerald cased-glass `ExtrudeGeometry` shade + white inner liner, beaded pull-chain + acorn finial, `bankersLampPoolTexture` decal | Dips dynamically via `bankersLampDipFactor` during `C2_SCARE_02` brownout; illuminates `OBJ_01` focal pool in `C2-S01` | `9` | `2,400` |
| **C2-A05** | `SpiralPlanner3D.tsx` (`OBJ_01`) | `[-1.10, 0.80, -2.05]` (North Study Desk) | Twin open cream pages, continuous `TubeGeometry` helical wire-O coil (`18` loops), glyph-free ruled ink-band strips, `Lathe` brass fountain pen, curved tortoiseshell bifocals (`renderOrder={2}` lenses), `$48,500` wire receipt slip | `20:45`: pen uncapped + `$48,500` receipt slip in foreground; `19:12`: receipt vanished (`cut`), pen capped neatly beside spine | `12` | `3,400` |
| **C2-A06** | `AllInOneMonitor3D.tsx` (`OBJ_04`) | `[-0.15, 1.05, -2.10]` (North Study Desk) | Curved `ExtrudeGeometry` brushed-aluminum swan stand, slim `24"` charcoal bezel (`0.54 × 0.34 m`), wireless keyboard & pebble mouse, `MonitorScreenFace` (`0.51 × 0.318 m`), `2.5 mm` `art-c2-webcam-led` mesh | `desktop2045` -> `privacyCurtain1922` (`C2_SCARE_02`) -> `popupAlert1912` (`19:12`) -> `calmGuide1914` (`19:14` eased); webcam LED double-blinks on `C2_SCARE_01` | `11` | `2,200` |
| **C2-A07** | `CredenzaDossierArt.tsx` (`OBJ_02`) | `[-3.05, 0.88, -3.60]` (NW Alcove) | Red-mahogany credenza doors & brass pulls, `3` gusseted Kraft accordion folders (`ExtrudeGeometry` pleats), `2` sealed ivory bank wire envelopes, spun-brass blotter lamp | Static forensic anchor; contact shadow + sharp core under credenza feet | `10` | `1,900` |
| **C2-A08** | `HearthMantelArt.tsx` (`OBJ_03`) | `[3.18, 1.56, -0.30]` (East Hearth) | Red-brick chimney skin, `ExtrudeGeometry` ogee-corbelled oak mantel, arched brass mesh fire screen, breathing `hearthEmberMaskTexture` bed, tilted maple portrait frame, beveled walnut-brass plaque, `Lathe` tambour mantel clock | Pure biographical warmth (`>= 1.6:1` contrast in `C2-S05`); ember pulse freezes under `pauseOpen \|\| reduceEffects`; mantel clock rewinds `20:45 -> 19:12` | `13` | `2,900` |
| **C2-A09** | `WingbackChair3D.tsx` & `EndTableCluster.tsx` (`OBJ_05`) | Chair `[2.68, 0.00, 2.42]`, Table `[1.78, 0.00, 1.82]` | `ExtrudeGeometry` swept wingback cheeks & arched crest, button-tufted forest-green cushions, `Lathe` mahogany legs, knitted throw, `Lathe` walnut pedestal table, pleated brass floor lamp, chamomile mug + steam card, `68°` oak phone dock (`OBJ_05`) + `PhoneDockGlow` | Steam card & dock glow hold steady under `reduceEffects`; dock glow scales to `0` on `C2_SCARE_06` `cut`; chair casts silhouette on `C2_SCARE_04` | `16` | `3,500` |
| **C2-A10** | `CorkPinboard3D.tsx` (`OBJ_06`) | `[-3.72, 1.52, -0.50]` (West Wall, faces `+X`) | Carved oak frame, linen-cork plane, `6` progressive index-card planes (`E1`–`E6`), `Lathe` brass pushpins, **sagged catenary `TubeGeometry` yarn threads** (`#b83238`, `#c98a2e`, `#2f8f83`), recoiling snapped `H3` strand | Reveals cards/yarn via `getCase02CollectedEvidence`, `getCase02SolvedHypotheses`, & `getCase02PlayedScares`; `C2_SCARE_05` parts dual-article yarn into `snappedYarnHalves` | `1`–`15` *(max 15)* | `1,300` |
| **C2-A11** | `DustMotesInstanced.tsx` | Room volume `[-2.8..2.8, 0.4..2.6, -3.4..2.8]` | Single `THREE.InstancedMesh` (`count = 64`, 8-tri octahedron flecks, `depthWrite={false}`) modulated by distance to `InvestigatorPenlight` cone & `BankersLamp3D` | `1` draw call total; freezes matrix updates (`0` motion) when `pauseOpen \|\| reduceEffects` | `1` | `512` |
| **Total** | **Full Settled Frame (Worst-Case Camera Frustum)** | — | **Zero `.glb` files; `100%` `raycast={noRaycast}`** | — | **`<= 153` (`<= 165` cap)** | **`~29,712` (`<= 45,000` cap)** |

### 2.3 North Storm Bay Window Layering (`BayWindowAlcove.tsx`, `R6.1`–`R6.5`)

To guarantee storm rain streaks, maple silhouettes, and the `C2_SCARE_04` transformer arc always render *behind* the wet leaf-clung glass while interior mullions and sheer curtains render *in front*—regardless of camera distance—the North bay (`x ∈ [-1.15, 1.15]`, centered at `x = 0.00`) uses explicit Z-slotting and Three.js `renderOrder`:

| Z Coordinate (World m) | Layer | Material & `renderOrder` | Behavior |
|---|---|---|---|
| `-4.95` | Night storm sky dome & distant utility power-pole transformer | `MeshBasicMaterial` / `MeshLambertMaterial`, `renderOrder={0}` | Cyan-white flash (`#b8f2ff`) on `C2_SCARE_04` (smooth blue swell under `reduceEffects`) |
| `-4.72` to `-4.55` | `3` bare autumn sugar-maple silhouettes + amber streetlamp glow | `MeshBasicMaterial` alpha silhouette, `renderOrder={0}` | Gentle branch sway (`0` motion when `pauseOpen \|\| reduceEffects`) |
| `-4.44` to `-4.28` | **Storm Rain Slot**: `110` diagonal instanced streaks (`InstancedMesh`) + wet porch soffit | `MeshBasicMaterial` `#9db8d6`, `transparent`, `depthWrite={false}`, `renderOrder={0}` | Drawn before glass; frozen at fixed slant under `pauseOpen \|\| reduceEffects` |
| `-4.24` (center) / `-4.20..-4.24` (30° side facets) | **Wet Bay Glass Facets**: `bayWindowStreakLeafTexture` (rivulets + 2 wet maple leaves) | `MeshLambertMaterial`, `transparent`, `depthWrite={false}`, **`renderOrder={2}`** | Drawn strictly **after** rain/silhouettes; catches transformer flash & goes dark on `cut` |
| `-4.21` to `-4.18` | Sloped honey-oak window seat/sill, Colonial mullions, transom bars | Opaque `MeshStandardMaterial` / `MeshLambertMaterial`, `renderOrder={0}` | Depth-tested opaque wood framing in front of glass |
| `-4.14` | Brass curtain rod & parted cream sheer curtains | `MeshLambertMaterial`, subtle pleat sway, `renderOrder={0}` | Interiors frame the bay; frozen when `pauseOpen \|\| reduceEffects` |

### 2.4 Active Scene Lighting & Shader Budget (`R3.4`, `OQ-1`)

`MargaretStudyRoom` and `Case02PresentScene` / `Case02FlashbackScene` preserve `case-02-investigation-study`'s exact **`1` `AmbientLight` + `4` `PointLight`s** (`castShadow={false}`, keeping `Case02LightBudget.test.ts` green) plus `InvestigatorPenlightRig`'s **`1` `SpotLight`** (`castShadow={false}` when toggled `ON` via `KeyF`), keeping cumulative `programsLinked <= 28`:

| Light Node Name | Type | World Position | `20:45` Aftermath (`ACT1`/`ACT2`) | `C2_SCARE_02` Brownout Dip | `C2_SCARE_06` `cut` Blackout | `19:12` Alert (`ACT3` B1–B3) | `19:14` Eased (`ACT3` B4 Safe) |
|---|---|---|---|---|---|---|---|
| `c2-ambient` | `AmbientLight` | — | `#5c6e8a` @ `0.24` | `#3d495e` @ `0.14` | `#000000` @ `0.00` | `#6e5652` @ `0.26` | `#7d7466` @ `0.30` |
| `c2-desk-banker-key` | `PointLight` | `[-0.82, 1.28, -2.08]` | `#ffe2a8` @ `2.45` (`d=3.2`) | Dips `× 0.22` (`bankersLampDipFactor`) | `0.00` | `#ffdca0` @ `2.10` | `#ffe6b8` @ `2.50` |
| `c2-parlor-floor-warm` | `PointLight` | `[2.05, 1.62, 1.70]` | `#ffcb85` @ `1.55` (`d=4.0`) | `#ffcb85` @ `0.85` | `0.00` | `#ffcb85` @ `1.65` | `#ffd498` @ `1.75` |
| `c2-hearth-ember-fill` | `PointLight` | `[3.10, 0.48, -0.30]` | `#ff6e2b` @ `0.95` (`d=3.4`) | `#ff6e2b` @ `0.70` | `0.00` | `#ff7b38` @ `1.25` | `#ff8442` @ `1.15` |
| `c2-bay-storm-key` | `PointLight` | `[0.00, 1.95, -3.95]` | `#6d8ec4` @ `0.85` (`d=5.2`) | `#5a77a8` @ `0.65` | `0.00` (`#b8f2ff` @ `3.4` on `C2_SCARE_04`) | `#c93842` @ `0.75` (monitor/storm tension) | `#7ea8be` @ `0.70` |
| `c2-penlight-spot` | `SpotLight` | Camera-attached (`KeyF`) | `#fff0cc` @ `2.20` (`ON`) / `0` (`OFF`) | Unchanged | `0.00` (disabled outside `ACT1`) | `0.00` | `0.00` |

### 2.5 Exact R3F Component Interfaces & Scare Visual Contract (`src/world/case02/art/*.tsx`)

All Case #02 3D art components accept plain, selector-derived props so zero components read `.run` or subscribe to raw timers:

```ts
import type { MonitorScreenKind } from '../case02Textures';

/** Scare & presentation visual inputs passed down from Case02PresentScene / Case02FlashbackScene. */
export type Case02ArtVisualState = {
  readonly mode: 'aftermath2045' | 'cutBlackout' | 'pov1912Alert' | 'pov1914Eased';
  readonly monitorScreen: MonitorScreenKind;
  readonly clockMinutes: number;          // 20*60+45 = 1245 in ACT1/2; sweeps to 19*60+12 = 1152 in ACT3
  readonly receiptsVisible: boolean;      // true in ACT1/2; false from C2_SCARE_06 `cut` onward
  readonly pauseOpen: boolean;
  readonly reduceEffects: boolean;
  readonly penlightActive: boolean;
  readonly scare01ElapsedMs: number | null; // Webcam LED double-blink
  readonly scare02ElapsedMs: number | null; // Banker's lamp brownout dip + privacyCurtain1922
  readonly scare04ElapsedMs: number | null; // Transformer cyan-white arc + wingback rug shadow
  readonly scare05Snapped: boolean;         // True once H3 + SUPPORTED snapped the echo-chamber yarn
  readonly scare06RewindActive: boolean;    // True during C2_SCARE_06 `dial_rewind` step
};

export type GrandfatherClock3DProps = {
  readonly clockMinutes: number;
  readonly pauseOpen: boolean;
  readonly reduceEffects: boolean;
  readonly rewindSpinActive: boolean;
};

export type BankersLamp3DProps = {
  readonly scare02ElapsedMs: number | null;
  readonly reduceEffects: boolean;
  readonly blackout: boolean;
};

export type SpiralPlanner3DProps = {
  readonly receiptsVisible: boolean; // Controls $48,500 wire receipt slip & uncapped vs capped fountain pen
};

export type AllInOneMonitor3DProps = {
  readonly screenKind: MonitorScreenKind;
  readonly followBlockName: string; // 'c2-monitor-emissive' (20:45) or 'c2-fb-monitor-emissive' (19:12)
  readonly scare01ElapsedMs: number | null;
  readonly reduceEffects: boolean;
};

export type CorkPinboard3DProps = {
  readonly collectedEvidenceIds: readonly ('E1' | 'E2' | 'E3' | 'E4' | 'E5' | 'E6')[];
  readonly solvedHypothesisIds: readonly ('H1' | 'H2' | 'H3')[];
  readonly yarnSnapped: boolean;
};

export type DustMotesInstancedProps = {
  readonly penlightActive: boolean;
  readonly pauseOpen: boolean;
  readonly reduceEffects: boolean;
};
```

### 2.6 Parametric Curve, Lathe & Extrude Geometry Specifications (`R5.1`–`R5.7`)

To keep total scene geometry under `~29,712` triangles (`<= 45,000` ceiling) while delivering authentic 1920s Craftsman silhouettes without `.glb` downloads, radial and curve tessellations are bounded explicitly:

1. **Stepped Spun-Brass Bases & Pushpins (`THREE.LatheGeometry`, `segments = 16`–`20`):**
   - `BankersLamp3D` base: 7-point 2D profile `[(0, 0), (0.088, 0), (0.084, 0.014), (0.062, 0.026), (0.056, 0.038), (0.018, 0.048), (0.012, 0.060)]` (`112` tris).
   - `EndTableCluster` walnut pedestal column & turned mahogany `WingbackChair3D` front legs: 9-point baluster urn profile (`segments = 16`, `256` tris each).
   - `CorkPinboard3D` brass pushpins: 5-point tack profile (`segments = 10`, `80` tris × `8` pins = `640` tris, or single merged/instanced group).
2. **Curved Cased-Glass, Swan-Neck Pediment & Wingback Cheeks (`THREE.ExtrudeGeometry`, `curveSegments = 10`, `bevelEnabled = false`):**
   - `BankersLamp3D` emerald shade: `135°` circular-arc shell (`innerR = 0.054 m`, `outerR = 0.059 m`) extruded `depth = 0.22 m` along `X` with inner warm-white reflector face (`#f7f1de`).
   - `GrandfatherClock3D` pediment crown: twin opposing S-scroll swan-neck arches (`depth = 0.26 m`) flanking a lathe-turned central brass finial (`y = 2.16..2.28 m`).
   - `WingbackChair3D` ear wings: swept ergonomic cheek silhouette (`y = 0.58..1.12 m`, `depth = 0.075 m`) flanking a 6-button diamond-tufted backrest cushion.
3. **Helical Wire-O Planner Binding & 3D Catenary Yarn (`THREE.TubeGeometry`):**
   - `SpiralPlanner3D` binding: custom `HelixCurve extends THREE.Curve<Vector3>` (`18` turns along `z ∈ [-2.16, -1.94]`, coil radius `0.0085 m`, wire radius `0.0011 m`, `tubularSegments = 108`, `radialSegments = 5` -> `1,080` tris).
   - `CorkPinboard3D` yarn links: `CatmullRomCurve3` built from `catenaryYarnPoints(from, to, sagMeters = 0.028, segments = 10)` (`radius = 0.0018 m`, `tubularSegments = 12`, `radialSegments = 5` -> `120` tris per yarn link):
     - `H1` (`#b83238` crimson): `E1 <-> E2`
     - `H2` (`#c98a2e` antique amber): `E3 -> E4`
     - `H3` (`#2f8f83` sage-teal): `E5 <-> E6`, plus the dual-article single-source bridge that transitions into `snappedYarnHalves` when `C2_SCARE_05` triggers.

```mermaid
stateDiagram-v2
  [*] --> Aftermath2045: Enter ACT1 (20:45)
  Aftermath2045 --> Scare01Blink: C2_SCARE_01 (1st DOM Anomaly)
  Scare01Blink --> Aftermath2045: Double-blink complete (webcam LED)
  Aftermath2045 --> Scare02Curtain: C2_SCARE_02 (19:22 Session Audit)
  Scare02Curtain --> Aftermath2045: privacyCurtain1922 + Banker Lamp dip
  Aftermath2045 --> Scare04Arc: C2_SCARE_04 (E5 $48,500 Wires)
  Scare04Arc --> Aftermath2045: Cyan-white Bay Transformer flash
  Aftermath2045 --> Scare05Snap: C2_SCARE_05 (H3 SUPPORTED single-source)
  Scare05Snap --> Aftermath2045: Pinboard yarn parts into drooping halves
  Aftermath2045 --> CutBlackout: C2_SCARE_06 (PRESS_CASE02_RECONSTRUCT)
  CutBlackout --> Pov1912Alert: Receipts vanish, Clocks rewind 20:45 -> 19:12
  Pov1912Alert --> Pov1912Alert: CALL_POPUP (popupAlert1912 holds)
  Pov1912Alert --> Pov1914Eased: BOOKMARKED_SUPPORT / CALL_EMILY (calmGuide1914)
  Pov1914Eased --> [*]: Proceed to ACT4 Notebook Debrief
```

---

## 3. Five Original Narrative & Forensic Vector SVG Illustrations (`src/ui/case02/art/`)

All five components are pure TypeScript + inline JSX `<svg>` modules with zero external imports (`eslint.config.js` `uiBoundary` + `noRemoteBoundary`), explicit `viewBox`, `role="img"`, required localized `label: string` (`aria-label={label}`), `focusable="false"`, and **zero static `id="..."` attributes** (`R9.1`–`R9.5`).

```ts
// Shared accessibility contract across src/ui/case02/art/*.tsx
export type Case02SvgArtProps = {
  readonly label: string;
  readonly className?: string;
};
```

| File (`src/ui/case02/art/`) | Export & Extra Props | `viewBox` | Visual Composition & Forensic / Emotional Role | Host Overlay(s) |
|---|---|---|---|---|
| `OhioDigestPhotoArt.tsx` | `OhioDigestPhotoArt(props: Case02SvgArtProps)` | `0 0 640 240` | Crisp editorial banner of suburban Maple Grove's brick town hall, white bandstand gazebo, golden sugar-maple canopy, and overcast November sky—grounding the legitimate local news site that the inline fake pop-up hijacked (`E1`). | `MargaretComputer.tsx` (*Ohio Daily Digest* tab, beneath `"Simulated dossier material"` badge) |
| `MargaretEmilyPortraitArt.tsx` | `MargaretEmilyPortraitArt(props: Case02SvgArtProps & { variant?: 'mantel' \| 'phone' })` | `0 0 360 280` | Warm, dignified vector illustration of fictional Margaret (67, silver bob, cardigan, tortoiseshell glasses) smiling beside adult daughter Emily on a cedar porch framed by russet maple leaves. Zero real-person likeness; safe for simultaneous mount in Mantel + Phone (`0` static IDs). | `MantelKeepsakeOverlay.tsx` (`OBJ_03`) & `MargaretPhone.tsx` (`Photos` app, `OBJ_05`) |
| `RetirementPlaqueArt.tsx` | `RetirementPlaqueArt(props: Case02SvgArtProps & { headline: string; schoolLine: string; honoreeLine: string })` | `0 0 420 260` | Beveled American walnut shield with brushed-brass inner plate, corner rosette rivets, engraved open-book & maple-leaf crest, rendering localized text props (*"34 Years — Maple Grove Elementary — Margaret Wilson"* / VI equivalent) cleanly. | `MantelKeepsakeOverlay.tsx` (`OBJ_03`) |
| `RemotePrivacyDiagramArt.tsx` | `RemotePrivacyDiagramArt(props: Case02SvgArtProps & { stepLabels: { localScreen: string; curtainMask: string; backgroundTransfer: string } })` | `0 0 600 220` | Chilling 3-column forensic schematic for `E4`: (Left) Victim PC displaying black Privacy Curtain bar; (Center) Hidden local OS layer accessing `Retirement_403b.pdf` & `CountyBank_Wire.pdf`; (Right) Abstract unverified remote session node (`?`)—zero flags or geographic/ethnic icons (`R1.5`, `R9.4`). | `MargaretComputer.tsx` (`TimelineSyncComparator` / `19:22:08` Session Audit `E4`) |
| `OhioHouseMapArt.tsx` | `OhioHouseMapArt(props: Case02SvgArtProps & { highlightZone?: 'all' \| 'desk' \| 'credenza' \| 'parlor' \| 'foyer' })` | `0 0 480 320` | Blueprint-parchment architectural floorplan vignette of the `7.6 m × 8.4 m` 3-zone Craftsman study, SW Foyer clock, North Bay alcove, NW Credenza, East Hearth, SE Parlor dock, and `OBJ_01`–`OBJ_06` callout dots. | `Case02Briefing.tsx` & `Case02Board.tsx` header |

---

## 4. 20-Shot Verification List & Crop Coordinates (`C2-S01`..`C2-S20`)

Every Shot is captured at **`1280 × 720`** and **`1920 × 1080`** in headless Chromium (`--project=chromium-headless`) using `virtualPointerLock.ts` (`R12.1`, `R12.2`). All 3D camera poses were verified in Node against `CASE02_LAYOUT` (`FOV = 60°`, `16:9` aspect, `yaw 180° = -Z`, `yaw 90° = +X`).

| Shot ID | Name | Phase / State | Camera Pose `(x, y, z, yaw°, pitch°)` or Screen | `reduceEffects` | `perfTarget` | Checks & Acceptance Criteria |
|---|---|---|---|---|---|---|
| **`C2-S01`** | **Spawn Focal Hierarchy** | `ACT1` (`20:45`, Lock held) | `(-1.10, 1.60, 2.75, 180°, -22°)` | `false` | **Yes** | `R3.1` (`plannerPool.p95 >= monitorScreen.p95`), `R2.1`, `R3.3`, `R10.4` |
| **`C2-S02`** | **Straight `KeyW` Desk Stop (`OBJ_01`)** | `ACT1` (`20:45`) | `(-1.10, 1.60, -1.35, 180°, -49°)` | `false` | **Yes** | `R3.2` (`pickTarget === 'OBJ_01'`), `R5.3` (`BankersLamp3D`), `R5.5` (`SpiralPlanner3D` + `$48,500` receipt) |
| **`C2-S03`** | **NW Credenza Dossiers (`OBJ_02`)** | `ACT1` (`20:45`) | `(-3.05, 1.60, -2.85, 180°, -44°)` | `false` | No | `R3.3`, `R4.3` (`T-04` mahogany), `R5.6` (`CredenzaDossierArt`) |
| **`C2-S04`** | **24" All-in-One Monitor (`OBJ_04`)** | `ACT1` (`20:45`) | `(-0.15, 1.60, -1.35, 180°, -36°)` | `false` | **Yes** | `R4.5` (zero 3D glyphs), `R7.1`, `R7.2` (`desktop2045` + `art-c2-webcam-led`) |
| **`C2-S05`** | **East Hearth Mantel (`OBJ_03`)** | `ACT1` (`20:45`) | `(1.60, 1.60, -0.30, 90°, -3°)` | `false` | **Yes** | `R2.4` (`mantelFront` vs `adjacentWallpaper` contrast `>= 1.6:1`), `R2.5`, `R5.6` |
| **`C2-S06`** | **West 3D Catenary Pinboard (`OBJ_06`)** | `ACT1` (`E1`–`E6` collected) | `(-2.85, 1.60, -0.50, 270°, -5°)` | `false` | **Yes** | `R4.3` (`T-12` linen-cork), `R5.7` (6 cards + sagged 3D `TubeGeometry` yarn) |
| **`C2-S07`** | **SE Reading Parlor & Wingback** | `ACT1` (`20:45`) | `(0.35, 1.60, 0.80, 54.5°, -22°)` | `false` | **Yes** | `R2.1`, `R2.6`, `R3.3`, `R5.4` (`WingbackChair3D`, Kashan rug, floor lamp, tea steam) |
| **`C2-S08`** | **North Storm Bay Window Alcove** | `ACT1` (`20:45`) | `(0.00, 1.60, -1.30, 180°, -2°)` | `false` | **Yes** | `R2.3` (North peel), `R6.1`–`R6.3` (`110` rain streaks & maples behind `renderOrder={2}` leaf glass) |
| **`C2-S09`** | **SW Foyer `GrandfatherClock3D`** | `ACT1` (`20:45`) | `(-2.15, 1.60, 1.90, 270°, -12°)` | `false` | No | `R5.2` (`2.28 m` walnut case, beveled glass, brass pendulum & weights, `20:45` lunar dial) |
| **`C2-S10`** | **SE Smartphone Dock Close (`OBJ_05`)** | `ACT1` (`20:45`) | `(1.10, 1.60, 1.82, 90°, -52°)` | `false` | No | `R7.5` (`68°` wooden dock silhouette & `phoneDockEdgeGlowTexture`) |
| **`C2-S11`** | **Scare States (`C2_SCARE_01` / `02` / `05`)** | `ACT1` / `ACT2` | Sub-captures at `C2-S04` (`webcam-led` + `privacyCurtain1922`) & `C2-S06` (snapped `H3` yarn) | `false` | No | `R5.3` (lamp dip), `R5.7` (`snappedYarnHalves`), `R7.2`, `R7.3` |
| **`C2-S12`** | **`InvestigatorPenlight` (`KeyF`) + Motes** | `ACT1` (`Penlight ON`) | `(-1.10, 1.60, 0.60, 180°, -18°)` | `false` | **Yes** | `R3.4`, `R3.5`, `R5.8` (`DustMotesInstanced` lit inside warm tungsten cone, `programsLinked <= 28`) |
| **`C2-S13`** | **`C2_SCARE_06` Rewind `cut` Blackout** | `ACT2 -> ACT3` (`cut` step) | Seated/transition pose facing North Desk (`clockPaused: true`) | `false` | No | `R7.6`, `R8.2` (`MonitorScreenFace`, `PhoneDockGlow`, & `Light_Pools` all completely dark) |
| **`C2-S14`** | **`ACT3` Beat 1 `19:12` Seated POV** | `ACT3` (`19:12`, `popupAlert`) | `CASE02_SEAT_FRAMINGS.beat1` (`y = 1.18 m` facing `-Z` desk) | `false` | **Yes** | `R7.4` (`popupAlert1912`), `R8.1` (`>= 4` shared surfaces), `R8.2` (`$48,500` receipt gone, pen capped) |
| **`C2-S15`** | **`ACT3` Beat 4 `CALL_POPUP` Outcome** | `ACT3` (`19:14`, `CALL_POPUP`) | `CASE02_SEAT_FRAMINGS.outcomePopup` | `false` | No | `R7.4` (alert persists up to pre-share halt; historical `$48,500` banner readable) |
| **`C2-S16`** | **`ACT3` Beat 4 Eased + `Reduce_Effects`** | `ACT3` (`BOOKMARKED_SUPPORT`) | `CASE02_SEAT_FRAMINGS.outcomeBookmark` | **`true`** | **Yes** | `R7.4` (`calmGuide1914`), `R8.3`, `R8.4` (`0` flashes, motes/curtains/pendulum frozen) |
| **`C2-S17`** | **`OBJ_04` Browser & `E4` SVG Schematics** | `ACT1` Overlay (`EN` & `VI`) | `MargaretComputer` (`OhioDigestPhotoArt` + `RemotePrivacyDiagramArt`) | `false` | No | `R9.1`–`R9.5` (simulated badge intact, zero ethnic/flag icons), `R10.1`–`R10.3` |
| **`C2-S18`** | **`OBJ_03` Mantel Portrait & Plaque SVGs** | `ACT1` Overlay (`EN` & `VI`) | `MantelKeepsakeOverlay` (`MargaretEmilyPortraitArt` + `RetirementPlaqueArt`) | `false` | No | `R9.1`–`R9.4` (zero duplicate IDs with Phone `Photos`), `R10.1`, `R10.2` |
| **`C2-S19`** | **Briefing & Board `OhioHouseMapArt`** | `BRIEFING` / `ACT2` (`EN` & `VI`) | `Case02Briefing` & `Case02Board` header | `false` | No | `R9.1`, `R9.2`, `R10.2` (VI diacritics & layout crisp at `720p` & `1080p`) |
| **`C2-S20`** | **`OBJ_01` Close-Up + `Case02Hud` Compact** | `ACT1` Overlay (`720p` & `1080p`) | `NotebookCloseup` open beneath `Case02Hud` (`data-compact`) | `false` | No | `R10.4` (`0` HUD/card overlap, clipping, or off-screen controls) |

### 4.1 Measured Luminance Crop Boxes (`tests/e2e/case02-art/case02Shots.ts`)

Derived directly from the perspective projection of `CASE02_SPAWN_POINT` (`C2-S01`) and `C2-S05`:

```ts
export const C2_S01_CROPS = {
  '1280x720': {
    plannerPool: { x: 576, y: 188, width: 128, height: 68 },   // centers on (640, 221) OBJ_01 + Banker's Lamp pool
    monitorScreen: { x: 726, y: 152, width: 82, height: 68 },  // centers on (766, 187) OBJ_04 24" screen face
  },
  '1920x1080': {
    plannerPool: { x: 864, y: 282, width: 192, height: 102 },  // centers on (960, 332)
    monitorScreen: { x: 1089, y: 228, width: 123, height: 102 }, // centers on (1149, 280)
  },
} as const;

export const C2_S05_CROPS = {
  '1280x720': {
    mantelFront: { x: 560, y: 300, width: 160, height: 130 },       // oak mantel, portrait & brass plaque (centered at x=640, y=343)
    adjacentWallpaper: { x: 160, y: 290, width: 140, height: 150 }, // unoccluded sage wallpaper left of chimney edge (x < 344 px)
  },
  '1920x1080': {
    mantelFront: { x: 840, y: 450, width: 240, height: 195 },
    adjacentWallpaper: { x: 240, y: 435, width: 210, height: 225 },
  },
} as const;
```

---

## 5. Measurement Protocol, Headless `virtualPointerLock.ts`, and Budgets

### 5.1 Zero-OS-Mouse-Lock Headless Capture Protocol (`R12.2`, `D-5`)

Running Playwright in `--headed` mode with native `canvas.requestPointerLock()` hijacks the developer's physical Win32 cursor. Therefore:

1. **Headless Only:** `case02Capture.spec.ts` (`CASE02_ART_CAPTURE=1`) and `case02Perf.spec.ts` (`CASE02_ART_PERF=1`) run **exclusively** on `--project=chromium-headless` (`headless: true`). Passing `--headed` or configuring `headless: false` is prohibited.
2. **`virtualPointerLock.ts` Init Script:** Before `page.goto('/')`, every capture/perf test calls `await installVirtualPointerLock(page)` (`tests/e2e/helpers/virtualPointerLock.ts`, owned by `case-02-investigation-study`), which stubs `Element.prototype.requestPointerLock` and `Document.prototype.exitPointerLock` inside the isolated browser context to update `document.pointerLockElement` and dispatch real `pointerlockchange` events through production `AppPointerLockPort`—exercising `100%` of the real `Interaction_Channel` and `Case02PlayerRig` `mousemove`/`keydown` paths with zero `src/` test backdoors and zero OS mouse capture.
3. **Output Isolation:** Captures write to `${ART_OUT_DIR}/case02-<sha>/<shot>-<width>x<height>.png` (defaulting to `../kiroween-art-captures/case02-<sha>/`, outside git and outside `test-results/`).

### 5.2 WebGL `perfProbe` Budgets & Same-Angle-Pair Regression Thresholds (`R12.3`–`R12.5`)

`case02Perf.spec.ts` reuses `installPerfProbe` and `sampleShotPerf` from `tests/e2e/environment-art/perfProbe.ts` (read-only import, `discardFrames = 60`, `recordFrames = 600`, `repeats = 3`) across all 10 `perfTarget: true` Shots (`C2-S01`, `C2-S02`, `C2-S04`–`C2-S08`, `C2-S12`, `C2-S14`, `C2-S16`):

| Metric | Absolute Ceiling | Relative Delta vs Task Base | Rationale & Action on Breach |
|---|---|---|---|
| **Draw calls / frame** | **`<= 165`** | `<= +15%` per task | Keeps software-WebGL CI (`SwiftShader`/`llvmpipe`) responsive; merge static trim meshes if exceeded |
| **Triangles / frame** | **`<= 45,000`** | `<= +25%` per task | Bounds `Lathe`/`Extrude`/`Tube` radial & tubular segments (`<= 16`–`24` radial segs) |
| **Shader programs linked** | **`<= 28`** cumulative | `<= +3` over full ACT1->ACT3 run | Prevents cold first-frame shader compile stalls on 2-core CI runners |
| **Active scene lights** | **`<= 4` `PointLight` + `1` `AmbientLight`** (`+ <= 1` penlight `SpotLight`) | `0` extra unbudgeted lights | Enforced both by code review and scene graph unit inspection |
| **Hardware GPU `p95` frame time** | `<= 18.4 ms` @ 60 Hz | `<= +10%` or `<= +2 × spreadMs` | Measured on hardware D3D11/Metal `Capture_Machine` (`R12.4`); software-WebGL frame times are informational |
| **Static bundle (`dist/assets`)** | **`0` `.glb` / `.webp` files** | **`<= +35 kB` JS + CSS gzip** (`P0 + P1` combined) | Verified from `npm run build` output against pre-art Case #02 base |

**Same-Angle-Pair Keep or Drop Rules:**
1. **KEEP** when every budget row above passes AND the Shot's quantitative/visual keep criterion holds (`C2-S01` `plannerPool.p95 >= monitorScreen.p95`; `C2-S05` contrast `>= 1.6:1`; `C2-S13` blackout luma `<= 0.005`).
2. **DROP / SIMPLIFY** automatically within the task when a prop sub-detail breaches draw-call/triangle caps without improving silhouette clarity at `1280 × 720`, recording before/after numbers in `.kiro/specs/case-02-environment-art/capture-log.md`.

### 5.3 Capture Log Schema (`.kiro/specs/case-02-environment-art/capture-log.md`)

Modeled directly on `.kiro/specs/case-01-environment-art/capture-log.md`, task `C2A-M4 / 4.2` writes `capture-log.md` with eight mandatory sections:
1. **Capture Environments & Commit Lineage:** OS, Node/Vite versions, headless Chromium build, hardware GPU `UNMASKED_RENDERER_WEBGL` string (for `perfProbe` `p95`) vs software WebGL string, Base SHA, and QA Head SHA.
2. **Static Bundle & Asset Delta Table (`dist/assets`):** Raw/gzipped sizes of `index.html`, CSS, JS chunks, `0` `.glb`/`.webp` check, and total gzip delta vs `<= +35 kB` cap.
3. **`1280 × 720` 20-Shot Table (`C2-S01`..`C2-S20`):** Camera `(x, z, yaw°)`, PNG filename, SHA-256 digest, and `C2-S01` / `C2-S05` crop metrics.
4. **`1920 × 1080` 20-Shot Table (`C2-S01`..`C2-S20`):** Full 1080p parity table + SHA-256 digests + crop metrics.
5. **WebGL `perfProbe` Table (`10` `perfTarget` Shots):** Median `p50Ms`, `p95Ms`, `spreadMs`, `drawCalls` (`<= 165`), `triangles` (`<= 45,000`), `programsLinked` (`<= 28`), and `KEEP` / `DROP` outcome.
6. **Asset Keep / Drop Ledger (`C2-A01`–`C2-A11` + 5 SVGs):** Per-asset visual & budget sign-off.
7. **Join-Point (`J-C2-1`–`J-C2-8`), `CREDITS.md` (`15/15` Case #01 + Case #02), & HUD/Readability Audit.**
8. **Human-Look Sign-Off Checklist.**

### 5.4 Design Decisions (`DD-1`–`DD-7`)

- **DD-1 (Single Texture Cache Namespace):** `case02Textures.ts` maintains its own `Map<string, DataTexture>` singleton cache (`c2-*` keys) rather than importing or mutating `src/world/art/proceduralTextures.ts`, guaranteeing `0` coupling with Case #01.
- **DD-2 (Lambert/Standard Hybrid Discipline):** Architectural skins receiving normal/roughness grazing highlights (`T-01`/`T-02` oak floor, `T-05`/`T-06` Kashan rug, `T-09`/`T-10` fireplace brick) use `MeshStandardMaterial` (`metalness <= 0.15`), while trim, foliage silhouettes, and paper props use lightweight `MeshLambertMaterial` so `programsLinked` stays `<= 28`.
- **DD-3 (`renderOrder={2}` Transparent Glass & Lenses):** Every refractive/wet transparent surface (`BayWindowAlcove` 3 facets, `GrandfatherClock3D` beveled door, `SpiralPlanner3D` bifocal lenses) sets `depthWrite={false}` and `renderOrder={2}` so `InstancedMesh` rain (`renderOrder={0}`) never sorts in front of glass.
- **DD-4 (`InstancedMesh` for Rain & Dust):** All `110` bay storm streaks share `1` `InstancedMesh`, and all `64` penlight dust motes share `1` `InstancedMesh` (`2` draw calls total for `174` atmospheric particles).
- **DD-5 (Inline Paint Over `<defs id>` in SVGs):** Where flat/layered vector shapes suffice, `src/ui/case02/art/*.tsx` avoids `<linearGradient id>` altogether; if a gradient is used, its ID is prefixed via `React.useId()` so simultaneous mounts in Mantel + Phone never collide (`R9.3`).
- **DD-6 (Opt-In Env Flags for Capture/Perf Specs):** `CASE02_ART_CAPTURE=1` and `CASE02_ART_PERF=1` gate the heavy 20-shot screenshot and `3 × 600`-frame sampling runs so default `npm run test:e2e` stays fast in CI while structural/unit/accessibility tests run on every `npm run test`.
- **DD-7 (Zero `.glb` Escape Hatch Needed):** Because all 11 Craftsman/evidence props decompose cleanly into `Lathe`, `Extrude`, and `Tube` primitives under `30k` triangles, the `.glb` gate is closed (`0` binary 3D models permitted).

---

## 6. Cross-Spec Ownership & Join-Point Matrix (`J-C2-1`–`J-C2-8`)

This spec owns `src/world/case02/case02Textures.ts`, `src/world/case02/art/**`, `src/ui/case02/art/**`, `tests/e2e/case02-art/**`, and `.kiro/specs/case-02-environment-art/capture-log.md`. Connections into sibling Case #02 specs follow strict join turns:

| Join ID | Target File(s) | Primary Spec Owner | Integration Rule |
|---|---|---|---|
| **J-C2-1** | `src/world/case02/MargaretStudyRoom.tsx` | `case-02-investigation-study` | Mounts `<CraftsmanRoomArt />` and `<BayWindowAlcove />` inside the shared room group without altering `CASE02_COLLISION_SET` or `CASE02_OCCLUDERS`. |
| **J-C2-2** | `src/world/case02/Case02PresentScene.tsx` | `case-02-investigation-study` | Mounts `GrandfatherClock3D`, `BankersLamp3D`, `SpiralPlanner3D`, `AllInOneMonitor3D`, `CredenzaDossierArt`, `HearthMantelArt`, `WingbackChair3D`, `EndTableCluster`, `CorkPinboard3D`, and `DustMotesInstanced` for `20:45`. |
| **J-C2-3** | `src/world/case02/Case02FlashbackScene.tsx` | `case-02-rewind-and-notebook` | Reuses the same `MargaretStudyRoom` + prop components parameterized by `Case02RoomLook` (`receiptsVisible: false`, `clockHandsMinutes: 19 * 60 + 12`, `monitorScreen: 'popupAlert1912' \| 'calmGuide1914'`). |
| **J-C2-4** | `src/world/case02/Case02Scares.tsx` & `InvestigatorPenlightRig.tsx` | `case-02-investigation-study` | Passes `scareState` (`C2_SCARE_01`..`06` elapsed ms) and `penlightPose` into art props as plain read-only props; art props never subscribe to raw timers on their own. |
| **J-C2-5** | `tests/e2e/helpers/virtualPointerLock.ts` & `tests/e2e/environment-art/perfProbe.ts` | `case-02-investigation-study` / `case-01-environment-art` | Imported **read-only** by `tests/e2e/case02-art/{case02Capture,case02Perf}.spec.ts`. |
| **J-C2-6** | `src/ui/case02/{Case02Briefing,Case02Board,overlays/MargaretComputer,overlays/MargaretPhone,overlays/MantelKeepsakeOverlay}.tsx` | `case-02-investigation-study` | Task `3.2` mounts the 5 `src/ui/case02/art/*.tsx` SVG components inside their designated figure slots while preserving all DOM `Evidence_Text`, `data-testid`s, and `"Simulated dossier material"` badges. |
| **J-C2-7** | `src/world/assets/CREDITS.md` | Shared repository ledger | Task `3.3` appends the Case #02 art section at EOF; automated test (`Property 9`) verifies all 15 Case #01 credit strings remain untouched. |
| **J-C2-8** | `src/world/{room,art,flashback}/**`, `src/ui/{hud,screens,pause,overlays}/**` | Case #01 specs | **Strictly read-only / untouched** (`0` diff lines permitted). |

---

## 7. Correctness Properties

A property is a universal invariant verified by automated property-based (`@fast-check/vitest`, `numRuns >= 100`) and structural tests across valid inputs.

### Property 1: Deterministic, Cached, Border-Clean, Glyph-Free `DataTexture` Synthesis
*For any* texture factory and valid parameter combination in `src/world/case02/case02Textures.ts`, repeated calls SHALL return the identical cached `DataTexture` reference, fresh synthesis from the same Mulberry32 seed SHALL produce byte-for-byte identical `Uint8Array` RGBA buffers with finite non-zero variance, albedo/screen/decal textures SHALL use `SRGBColorSpace` while roughness/relief textures use `NoColorSpace`, and every `ClampToEdgeWrapping` decal/pool texture SHALL have `alpha === 0` across 100% of outer border pixels (`x ∈ {0, W-1}` or `y ∈ {0, H-1}`) with `generateMipmaps === false`.
**Validates: Requirements 4.1, 4.2, 4.3, 4.4, 4.5**

### Property 2: Screen & Dock Follow-Factor Clamping and Blackout Safety
*For any* Three.js `Material | null | undefined` and any `baseIntensity` in `(-∞, +∞)`, `case02ScreenFollowFactor(material, baseIntensity)` SHALL return `0` whenever `material` is missing, not a `MeshLambertMaterial` / `MeshStandardMaterial` with finite `emissiveIntensity`, or `baseIntensity <= 0`, and SHALL otherwise return a finite scalar clamped to `[0, 1]` that evaluates to `0` when `emissiveIntensity === 0` (`C2_SCARE_06` `cut`), while `monitorScreenPeakLuma('desktop2045') < monitorScreenPeakLuma('popupAlert1912')`.
**Validates: Requirements 3.1, 7.2, 7.4, 7.6, 8.2**

### Property 3: Spawn Focal Luminance Dominance and Hearth Mantel Contrast
*For both* required viewports (`1280 × 720` and `1920 × 1080`), in `C2-S01` the 95th-percentile ITU-R BT.709 relative luminance of `C2_S01_CROPS[vp].plannerPool` SHALL be greater than or equal to that of `C2_S01_CROPS[vp].monitorScreen`, and in `C2-S05` the WCAG luminance contrast ratio `(L_hi + 0.05) / (L_lo + 0.05)` between `C2_S05_CROPS[vp].mantelFront` (p95) and `C2_S05_CROPS[vp].adjacentWallpaper` (p95) SHALL be at least `1.6:1`.
**Validates: Requirements 2.4, 3.1, 12.1**

### Property 4: Raycast Immunity and Straight-Walk Corridor Clearance
*For every* `THREE.Mesh` and `THREE.InstancedMesh` instantiated across `src/world/case02/art/**`, its `raycast` handler SHALL equal `noRaycast` (`0` raycast intersections for any ray), and *for every* decorative mesh whose world bounding box has `maxY > 0.005 m`, its XZ projection SHALL be strictly disjoint from the `CASE02_SPAWN_POINT -> OBJ_01` walk strip `x ∈ [-1.40, -0.80]`, `z ∈ [-1.35, 2.75]`.
**Validates: Requirements 1.2, 3.2**

### Property 5: Motion Freeze Under `pauseOpen || reduceEffects` and Flash-Rate Ceiling
*For any* `elapsedSec >= 0`, `scareElapsedMs >= 0`, and mote index `i ∈ [0..63]`, whenever `pauseOpen === true` or `reduceEffects === true`, `pendulumTheta` velocity, `dustMoteOffset` delta, curtain/maple gust offset, and tea-steam drift SHALL equal `0`; furthermore, across any `1,000 ms` sliding window of `bankersLampDipFactor` or `webcamLedIntensity`, upward flash transitions SHALL NOT exceed `3` when `reduceEffects === false` and SHALL equal `0` strobe flashes when `reduceEffects === true`.
**Validates: Requirements 5.2, 5.3, 5.4, 5.8, 6.4, 6.5, 7.3, 8.4**

### Property 6: 3D Catenary Yarn Sag and `C2_SCARE_05` Recoil Continuity
*For any* pair of distinct pin coordinates `(from, to)` on `CorkPinboard3D` (`x = -3.72 m`) and `sagMeters > 0`, `catenaryYarnPoints(from, to, sagMeters, N)` SHALL start exactly at `from`, end exactly at `to`, and satisfy `point[k].y < lerp(from.y, to.y, k / N)` for all interior nodes `0 < k < N`; and for any `snapProgress01 ∈ (0, 1]`, `snappedYarnHalves(from, to, snapProgress01)` SHALL produce two disjoint strands anchored at `from` and `to` whose free tips droop monotonically lower in `Y` as `snapProgress01` increases.
**Validates: Requirements 5.7**

### Property 7: Vector SVG Accessibility, Static Purity, and Multi-Mount ID Safety
*For every* component in `src/ui/case02/art/*.tsx` and *for any* non-empty `EN` or `VI` localized `label` string, rendering two instances simultaneously in the same DOM document SHALL produce two `<svg role="img">` roots each matching its exact `aria-label`, explicit positive `viewBox`, zero `http:`/`https:`/`<image>` external references, zero `data-testid`/`data-evidence` attributes inside decorative paths, and **zero duplicate `id` attributes** anywhere in `document.querySelectorAll('[id]')`.
**Validates: Requirements 9.1, 9.2, 9.3, 9.4, 10.2, 11.1**

### Property 8: Selector-Only Access and ESLint Layer Boundary Compliance
*For every* production file under `src/world/case02/**` and `src/ui/case02/art/**`, static AST inspection (`src/ui/selectors-only.test.ts` and `eslint .`) SHALL report `0` `.run` property accesses, `0` direct `getState().*` reads, `0` forbidden cross-layer imports (`world` <-> `ui`, `world` -> `locales`/`cases`/`app`), `0` network globals (`fetch`, `XMLHttpRequest`, `WebSocket`), and `0` imports or mutations of Case #01 `src/world/{room,art,flashback}/**`.
**Validates: Requirements 1.1, 1.2, 1.3, 11.1**

### Property 9: Non-Destructive `CREDITS.md` Superset Invariant
*On any* repository state after task `C2A-M3 / 3.3`, `src/world/assets/CREDITS.md` SHALL contain `100%` of the `15` verified Case #01 asset/module identifiers (`lightPools.ts` through `PlusJakartaSans-Variable.ttf`) unchanged AND SHALL contain every newly added Case #02 texture, 3D prop, and SVG art module filename.
**Validates: Requirements 11.2, 11.3**

### Property 10: WebGL Frame Geometry, Light Count, and Bundle Ceiling Compliance
*Across all* 10 `perfTarget` 3D Shots (`C2-S01`, `C2-S02`, `C2-S04`–`C2-S08`, `C2-S12`, `C2-S14`, `C2-S16`), settled-frame WebGL instrumentation SHALL record `drawCalls <= 165`, `triangles <= 45,000`, `programsLinked <= 28`, active `PointLight` count `<= 4`, active `AmbientLight` count `<= 1`, `0` `.glb`/`.gltf` network or bundle entries, and `0` occurrences of `--headed`, `headless: false`, or `waitForTimeout` in `tests/e2e/case02-art/**`.
**Validates: Requirements 3.4, 5.1, 12.2, 12.3, 12.4, 12.6**

---

## 8. Testing Strategy

1. **Pure Node Unit & Property Suite (`Vitest` + `@fast-check/vitest`):**
   - `src/world/case02/case02Textures.test.ts`: Tests `Property 1` and `Property 2` across all 18 textures + `phoneDockEdgeGlowTexture` (singleton identity, seed determinism, dimensions, `SRGBColorSpace` vs `NoColorSpace`, `alpha === 0` border scan, `monitorScreenPeakLuma` ordering, `case02ScreenFollowFactor` edge cases).
   - `src/world/case02/art/case02ArtMath.test.ts`: Tests `Property 5` and `Property 6` with `fc.assert` (`numRuns: 200`) across `pendulumTheta`, `clockHandAngles`, `catenaryYarnPoints`, `snappedYarnHalves`, `bankersLampDipFactor`, `webcamLedIntensity`, and `dustMoteOffset`.
   - `src/world/case02/art/case02ArtScene.test.ts`: Instantiates R3F/Three geometry builders in pure Node to verify `Property 4` (`100%` `noRaycast`, walk-strip `x ∈ [-1.40, -0.80], z ∈ [-1.35, 2.75]` clearance, light count `<= 4` `PointLight`s + `1` `AmbientLight`, triangle budget `<= 45,000`) and `Property 9` (`CREDITS.md` superset check).
2. **Component & Accessibility Suite (`Vitest` + `jsdom` + Testing Library):**
   - `src/ui/case02/art/case02SvgArt.test.tsx`: Renders all 5 SVG components in both `EN` and `VI` (including dual simultaneous mount of `MargaretEmilyPortraitArt`), verifying `Property 7` (`role="img"`, `aria-label`, `viewBox`, zero external URLs, zero duplicate `id`s) and running `src/ui/selectors-only.test.ts` (`Property 8`).
3. **Headless Playwright 20-Shot & WebGL `perfProbe` Journeys (`tests/e2e/case02-art/`):**
   - `case02Capture.spec.ts` (`CASE02_ART_CAPTURE=1`) and `case02Perf.spec.ts` (`CASE02_ART_PERF=1`): Run strictly on `--project=chromium-headless` with `virtualPointerLock.ts`, verifying `Property 3` (`C2-S01` luminance & `C2-S05` `>= 1.6:1` contrast) and `Property 10` (`drawCalls <= 165`, `triangles <= 45,000`, `programsLinked <= 28`), while `tests/e2e/readability.spec.ts` guards `R10.1`–`R10.4`.
