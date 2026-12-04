# Design Document

## Overview

This design turns the requirements of `case-01-environment-art` into a list of shots, a list of assets, a small set of new art modules behind narrow interfaces, a measurement protocol and an ownership plan. It changes no behavior: every visual change rides on values the World already has (`getPhase`, RoomLook, the scare Engine_Events), and every join with a file of another spec is either avoided or done by that file's owner in a written turn.

Three choices shape the design:

1. **Procedural first.** New 3D surfaces are React Three Fiber meshes and `THREE.DataTexture` textures, written like `src/world/art/proceduralTextures.ts` (deterministic Mulberry32 noise, singletons, no image URL). This keeps the build static, the asset list empty and the load size flat.
2. **Shade, do not glow.** Light_Pools darken the surface around a lit area and Contact_Shadows darken where objects meet the floor. Neither emits light, so the SCARE_05 light cut and its Reduce-effects fade still take the whole Room dark (requirements D-2, R5.7).
3. **Art files own the art.** No task in any spec owns `src/world/art/**`; PR #46 created it. This spec owns it outright, plus the new folders `src/ui/overlays/photos/` and `tests/e2e/environment-art/`. Files of `investigation-room` and `rewind-and-debrief` are joined only as "Ownership and turns" sets out.

### Baseline and what already exists

The Art_Baseline is `main` at `d51dc7e1bf76157d6ded88b7bba23e159553588e`, the merge of PR #46 (head `86a95288e649cc0b1c6c2d9cbdcf3c3b4604034e`, same tree). PR #36 (head `16ac576`) was closed unmerged when #46 merged. Everything below was checked in the code at `d51dc7e`, not taken from PR text. The next `main` commit, `5e433bb` (PR #47: `rewind-and-debrief` 7.1–7.5, checkpoints `investigation-room/18` and `rewind-and-debrief/8`), changed only files under `tests/e2e`; its `src` tree is identical to the Art_Baseline's.

| Area | Where | What is there |
|---|---|---|
| Procedural textures | `src/world/art/proceduralTextures.ts` (with `proceduralTextures.test.ts`) | `encausticTileTexture` and its roughness map, `plasterWallTexture`, `dampStainDecalTexture`, `exposedBrickDecalTexture`, `woodVeneerTexture`, `peelingDoorTexture`, `chairScuffDecalTexture`, `contactShadowTexture`, `cupRingDecalTexture`, `tornPaperEdgeTexture`, `familyPortraitTexture`, `withRepeat`, `getAllProceduralTextures`, `createPrng`. No laptop-screen texture. |
| Contact shadows and decals | `RoomArchitectureArt.tsx` §5 and §8, `PresentArtProps.tsx` §3, `FlashbackArtProps.tsx` | Under-desk and four-leg contact shadows, the shared cup ring, damp stain, exposed brick and one cobweb decal; chair drag scuff and the fallen-chair shadow; a 0.38 m contact shadow plane under the wastebasket at opacity 0.62; shadows under the 23:15 chair, passbook, laptop and phone. In the spawn capture the wastebasket and Desk legs still read weakly anchored. |
| Room architecture | `RoomArchitectureArt.tsx`, mounted in `Room` for both times | Floor, plaster walls and ceiling, wainscot and skirting, colonial door with lockset, Desk veneer and drawer apron, side-shelf skins with a book, cabinet doors with cloth and tied papers, wastebasket with two crumpled papers, OBJ_03 portrait frame and OBJ_06 pinboard, three-layer north window (backdrop, sill, mullions, iron bars, latch, curtains). `Room.tsx` skips the six occluded shell slabs. Every art mesh has `raycast={noRaycast}`. |
| 23:40 props | `PresentArtProps.tsx`, mounted in `PresentProps` | Torn passbook halves with paper core, notebook and sticky note, uncapped pen, toppled chair, tea cup, laptop bezel, hinge, keys and cord, face-down phone with a case leaking one lit edge, fluorescent trough. |
| 23:40 lights | `Room.tsx` (`investigation-room`) | Ambient `#7f98bd` 0.26, tube point light 14, `present-passbook-key` 2.6 at distance 2.1, window lightning light, laptop spill 0.42 at distance 0.9, fog 2.8–8.5. Four point lights, plus one in `SceneScares.tsx`. Present rain: 70 instanced streaks at `minZ + 0.03`. |
| 23:15 props | `FlashbackArtProps.tsx`, mounted in `FlashbackProps` | Upright chair, intact passbook and capped pen, shared tea cup, laptop with four glyph-free bars keyed to `look.laptop`, face-up phone (`art-fb-phone`) with notification bars that turn off for `screenOff`. The phone art is a separate group from the phone block of `flashbackBlocks.ts`. |
| 23:15 lights | `FlashbackLights.tsx` (`rewind-and-debrief`) | Fog, ambient and point light per mode, `fb-tungsten-desk-fill` in `warmDim`, `fb-cold-red-desk-key` in `coldRed`, `fb-laptop-spill` coloured by `look.laptop`. RoomLook gives `greenProfit` until Beat 3 `frozen`, then `redFrozen`. |
| Laptop screens | `roomBlocks.ts` `laptop-screen` (emissive 0.62) and `laptop-line-*`; `flashbackBlocks.ts` `LAPTOP_SCREENS` | Emissive boxes with bars. |
| HUD and menu | `src/ui/hud/`, `src/ui/screens/`, `src/ui/pause/`, `src/ui/theme/` | Approved by the user. Only visible bugs are recorded (R9). |
| Image_Magnifier | `src/ui/magnifier/ImageMagnifier.tsx`, `hitAreas.ts` | 120 px lens at zoom 2.5 over a 480 × 360 photo drawn twice. `EXPERT_AREAS`: `CERT_TEXT {150,190,138,100}`, `SIX_FINGER {300,226,96,80}`. `OFFICER_AREAS`: `INSIGNIA {96,150,72,56}`, `NAMEPLATE {204,196,120,36}`, `ACCOUNT {48,292,384,44}`. (20, 20) and (440, 40) are outside all five. |
| Photos | `Laptop.tsx` `ExpertPhoto` (inline SVG), `Thread2.tsx` `OfficerPhoto` (inline SVG plus two DOM boxes), `Cabinet.tsx` `cabinet-portrait-frame` (SVG, viewBox 220 × 175) | The officer photo's account box carries `data-testid="officer-account-line"` inside the content the lens draws twice (open defect in `investigation-room/HANDOFF.md`). |
| Credits | `src/world/assets/CREDITS.md` | Zero external files; the procedural textures and art files are listed; the external-asset table is empty. No image, model or audio file is tracked in git. |

Initial load on the Art_Baseline (`npm run build`, Vite 8.4.1, Node 22.20.0): `index.html` 0.44 kB, CSS 92.61 kB (16.73 kB gzip), one JS chunk 1,519.90 kB (416.91 kB gzip).

### The gap

- From the door, the red laptop is brighter than the torn passbook and pulls the eye first; the passbook halves read as small red slivers (R3.1).
- The Desk legs and the wastebasket look weakly anchored at the spawn angle (R3.3).
- There is no glass in the window. The Present rain falls between the backdrop and the bars; the 23:15 rain falls behind the wall and cannot be seen (R3.4, R4.4, requirements OQ-4).
- The Family_Corner is close to black from inside the room (R2.2).
- The laptop screens are bars that do not say "frozen" or "profit" (R5.1, R5.2).
- The 23:15 phone art and the phone block are separate groups, so a vibration applied to the block alone would leave the art behind (R5.5).
- The photos may or may not gain from a redraw; that is decided on Same_Angle_Pairs (R6.1).

## Architecture

### Files and interfaces

New files, all owned by this spec:

| File | Exports | Notes |
|---|---|---|
| `src/world/art/lightPools.ts` | `coldPoolShadeTexture()`, `warmPoolShadeTexture()`, `contactCoreTexture()`, `glassStreakTexture()` | DataTexture singletons built with `createPrng` from `proceduralTextures.ts` (read-only import). A shade texture is transparent in the lit centre and darkens outward; `contactCoreTexture` is a small, dark, sharp-edged core used under the wide soft `contactShadowTexture`. |
| `src/world/art/laptopScreens.ts` | `type ScreenKind = RoomLook['laptop']`, `SCREEN_TEXTURE_HEIGHT = 160`, `laptopScreenTexture(kind, aspect)`, `screenPeakLuma(kind)`, `screenFollowFactor(material, base)` | Pure, no React. One texture per kind and aspect (cached), `height` 160 texels and `width` `Math.round(160 × aspect)`, so the shapes keep their proportions on either screen. Glyph-free (D-1 of requirements). `redText` (23:40) and `redFrozen` (23:15 from `frozen`) share one frozen layout so the Player links the two screens. `screenFollowFactor` returns `clamp(material.emissiveIntensity / base, 0, 1)`, and 0 when `material` is undefined or is not a `MeshLambertMaterial`. |
| `src/world/art/LaptopScreenFace.tsx` | `LaptopScreenFace({ kind, width, height, followBlock })` | A plane with `meshBasicMaterial` `map` set to `laptopScreenTexture(kind, width / height)`, `toneMapped={false}`, `raycast={noRaycast}`. Mounts: 23:40 `width 0.30, height 0.20` on the 0.32 × 0.22 `laptop-screen` (`LAPTOP_SCREEN` in `roomBlocks.ts`); 23:15 `width 0.30, height 0.225` on the 0.32 × 0.24 `fb-laptop-screen` (`SCREEN_SIZE` in `flashbackBlocks.ts`), both inside the bezel. It finds the block it covers with `useThree().scene.getObjectByName(followBlock)` (blocks are named by `id` in `Room.tsx` and `FlashbackProps.tsx`), resolved once per mount and resolved again on a frame where it returned undefined. The base is fixed per block: `PRESENT_BLOCKS` `laptop-screen.emissiveIntensity` (0.62) for `'laptop-screen'`, `LAPTOP_SCREENS[kind].emissiveIntensity` for `'fb-laptop-screen'` (both read-only imports). Each frame it sets its colour to `screenFollowFactor(material, base)`; if the object or a `MeshLambertMaterial` is not found the factor is 0 and the face is dark, never at full brightness. It writes nothing to that block. This keeps R5.7 without editing `Room.tsx`. |
| `src/ui/overlays/photos/ExpertPhotoArt.tsx` | `ExpertPhotoArt(props: { label: string; found: readonly Tab2Anomaly[] })`, `EXPERT_FEATURES` | P1. Vector SVG with a 480 × 360 viewBox, or a WebP under DD-4 shown as an `img` with empty `alt` in a 480 × 360 box. The root carries `role="img"` and `aria-label={label}`, as the wrapper of today's `ExpertPhoto` does. `EXPERT_FEATURES` gives the visible centre of each drawn Sign, in photo px, each within 12 px of its `EXPERT_AREAS` rectangle centre (R6.3). The caller passes `label={t(language, UI_KEYS.laptopExpertPhoto)}`. |
| `src/ui/overlays/photos/OfficerPhotoArt.tsx` | `OfficerPhotoArt(props: { label: string; accountText: string; marked: readonly (keyof typeof OFFICER_AREAS)[] })`, `OFFICER_FEATURES` | P1. Vector SVG with a 480 × 360 viewBox, or a WebP under DD-4 in a 480 × 360 box, plus two DOM boxes inside their rectangles, as today: the garbled name plate (`aria-hidden`) and the account strip, which renders `accountText` and is not `aria-hidden`. The root carries `role="img"` and `aria-label={label}`. The caller passes `label={t(language, UI_KEYS.thread2IdPhoto)}` and `accountText={t(language, UI_KEYS.thread2Account)}`. `OFFICER_FEATURES` points lie within 12 px of their `OFFICER_AREAS` rectangle centres (R6.3). No `id`, `data-testid` or `data-evidence`. |
| `src/ui/overlays/photos/FamilyPhotoArt.tsx` | `FamilyPhotoArt()` | P1. Vector SVG with the same 220 × 175 viewBox as the current frame, so `.cabinet-portrait-frame svg` in `paper-overlays.css` fits it unchanged, or a WebP under DD-4 shown as an `img` with empty `alt` that fills the frame width as the SVG does, with inline `display: block; width: 100%; height: auto; aspect-ratio: 220 / 175`, because `.cabinet-portrait-frame svg` styles only `svg`, the frame is responsive (about 180 to 200 CSS px wide in the `minmax(12.5rem, 15rem)` card column) and `src/ui/theme/**` is not edited (J-11). |

Changed files owned by this spec: `RoomArchitectureArt.tsx`, `PresentArtProps.tsx`, `FlashbackArtProps.tsx`.

`FlashbackArtProps` gains one prop and one export:

```ts
export type FlashbackArtPropsProps = {
  look: RoomLook;
  /** 'inline' (default) renders the phone art here, as today; 'external' leaves it to the caller. */
  phone?: 'inline' | 'external';
};
/** The Phone_Cluster of the 23:15 phone, without its Contact_Shadow, in Desk coordinates. */
export function FlashbackArtPhone(props: { look: RoomLook }): JSX.Element;
```

With the default `'inline'` nothing changes for `FlashbackProps`. The owner of `FlashbackProps.tsx` switches to `'external'` and places `FlashbackArtPhone` inside the vibration wrapper in its own turn (join point J-3). The phone's Contact_Shadow stays in `FlashbackArtProps` and does not move.

### Layering of the window

The window is a pane on the wall face, not an opening (requirements OQ-4). The layers in front of the pane, measured from the north wall face `minZ`, are below. The z offsets order the opaque layers only. Three.js draws transparent objects sorted by `renderOrder`, then by the distance of each object's position from the camera; the Present `window-rain` and the 23:15 `fb-rain` are instanced meshes at the origin, which is nearer the camera than the glass from every Shot. So the glass mesh sets `renderOrder={2}`, and rain and `window-glow` keep the default 0: the glass is drawn after every rain and glow layer in both times, whatever the object distance.

| z offset | Layer | Owner |
|---|---|---|
| +0.0015 | art north wall plane | this spec (`RoomArchitectureArt`) |
| 0 to +0.020 | `window-pane` block | `investigation-room` (`roomBlocks.ts`), unchanged |
| +0.0215, +0.0222 | night backdrop and roof silhouettes | this spec |
| +0.025 | Present `window-glow` | `investigation-room` (`Room.tsx`), unchanged |
| +0.024 to +0.032 | **rain slot**: Present rain at +0.03 today | Present: `investigation-room`, unchanged. 23:15: `rewind-and-debrief` (J-5) |
| +0.034 | **new glass layer**: `meshLambertMaterial`, transparent, `glassStreakTexture`, `depthWrite={false}`, `renderOrder={2}` | this spec |
| +0.037 to +0.044 | iron bars, mullion, transom | this spec, unchanged |
| +0.060 and up | latch, curtain rod, curtains | this spec, unchanged |

The glass is Lambert, so lightning (the window light) brightens its streaks and the light cut takes it dark. With Reduce effects on, the window light already changes gradually (IR-R23.13); the glass follows it and adds no motion.

### Phone vibration, Reduce effects and readable DOM

Behavior stays with `rewind-and-debrief`; this design only says what the Player should see once those tasks land.

- **Vibration in the right place.** At each text-message arrival step (`g1`–`g4` of `beat2`; `officer`, `follow1`, `follow2` of `beat4`), `rewind-and-debrief/11.3` offsets the phone. R5.5 applies only once 11.3 and J-3 have both merged. Once J-3 is done, the offset moves the `flashbackBlocks` phone block and `FlashbackArtPhone` together: body, case, lit screen and notification bars move as one Phone_Cluster on the Desk beside Ms. Lan's hand, while the Desk, the passbook, the tea cup and the phone's Contact_Shadow stay still. Minh's call has no vibration (RD-R4.9).
- **Still under Reduce effects.** `phoneOffsetAt` returns zero and `cameraRigFrame` adds no jitter (`rewind-and-debrief/11.2`, 11.3); the motionless highlight is on the Beat_Panel (`rewind-and-debrief/12.3`). Nothing the Art_Pass adds moves or changes over time on its own (R1.6): it adds no rain, the 23:40 rain stays `window-rain` and the 23:15 rain stays `fb-rain` (J-5); no texture scrolls, no decal animates. The 23:15 curtain sway belongs to `flashbackBlocks.ts` and is unchanged.
- **DOM still readable.** The Art_Pass draws nothing in the Effect_Layer, HUD layer or Overlay layer except the P1 photos, which sit inside their Object_Screens below the Evidence_Text of the same screen (IR D-11). The Beat 3 shake moves the canvas only (RD-R19.3). `tests/e2e/readability.spec.ts` and `rewind-and-debrief/14.3` (the Reduce effects journey) are the checks.

### GLB gate

No model file is planned in this pass. Procedural geometry already gives every object its silhouette at the fixed camera angles, and the team notes record that heavy 3D assets cost other Kiroween entries time. A task may propose one GLB for one object only if its Same_Angle_Pair at the object's Shot shows a silhouette or close-up clearly better than procedural at that same angle. The proposal must state:

- units in metres, scale 1, +Y up, front facing +Z in model space;
- the pivot at the object's floor or Desk contact point, so it drops onto the existing anchor;
- materials as `MeshLambertMaterial`-compatible colour maps only (no PBR maps that add shader variants), textures embedded, power-of-two, at most 512 px;
- file size at most 150 kB, counted in the load-size row of the thresholds;
- loader: `useGLTF` from Drei with the file bundled by Vite (`?url`), wrapped in `Suspense` whose fallback is the current procedural group, so a load failure shows the procedural object;
- `raycast` disabled on every node, so targeting and anchors do not change;
- source URL and a CC0 or OSS-compatible license recorded in `src/world/assets/CREDITS.md` (IR-R7.5).

No Blender step is required of anyone and no bulk export is planned. Adding Drei or any package needs the `case-engine` owner's sign-off (AGENTS.md).

## Shot list

Every Shot is captured at 1280 × 720 and 1920 × 1080, Language EN, Reduce effects off unless the row says otherwise. Poses use the conventions of `layout.ts` (+X right, yaw 180° faces the Desk, 90° faces +X). The capture journey reaches each pose with keys and mouse as a Player would, through the helpers in `tests/e2e/helpers/journey.ts`, and records the `data-camera` value (x, z, yaw; pitch is not reported, so the journey applies the same mouse delta every run).

| Shot | Pose or screen | State | Checks | Art_Baseline capture |
|---|---|---|---|---|
| S-01 Spawn | Spawn_Point (−1.1, 1.6, 2.5), yaw 180°, pitch −38°; crop boxes `passbookPool` and `laptopScreen` per size | ACT1, Pointer Lock held | R3.1, R3.3, R5.1, R5.4, R9.2 | Captured with Click_To_Continue over the room (survey). Recapture with Pointer Lock |
| S-02 Desk stop | (−1.1, 1.6, −0.25), yaw 180°, pitch −38°, OBJ_01 Target | ACT1 | R3.1, R3.2 | Awaiting capture |
| S-03 OBJ_02 | (−1.1, 1.6, 0.30), yaw 180°, pitch ≈ −55° | ACT1 | R3.3 | Awaiting capture |
| S-04 OBJ_04 | (−0.65, 1.6, 0.0), yaw 180°, pitch ≈ −33° | ACT1 | R5.1, R5.3 | Awaiting capture |
| S-05 OBJ_05 | (0.5, 1.6, −0.3), yaw 227°, pitch −38.5° | ACT1 | R5.4 | Awaiting capture |
| S-06 Work_Corner and window | from S-02, turn to yaw 155°, pitch −2° | ACT1 | R2.1, R3.4 | Awaiting capture |
| S-07 Family_Corner | (1.0, 1.6, 0.1), yaw 160°, pitch −15° | ACT1 | R2.2, R2.4 | Awaiting capture |
| S-08 Seat_View Beat 1 | `beat1` framing | ACT3, `warmDim`, `greenProfit` | R4.1, R4.2, R4.3, R5.2 | Awaiting capture |
| S-09 Seat_View Beat 3 frozen | `beat3` framing after `frozen` | ACT3, `coldRed`, `redFrozen` | R4.3, R5.2 | Awaiting capture |
| S-10 Seat_View Beat 4 arrival | `beat4` framing at the `officer` step | ACT3 | R5.5 (after `rewind-and-debrief/11.3`) | Awaiting capture |
| S-11 S-10 with Reduce effects | as S-10 | Reduce effects on | R5.6, R8.1 | Awaiting capture |
| S-12 Neutral Consequence | `consequence` framing | outcome neutral, `screenOff` | R4.5 | Awaiting capture |
| S-13 23:15 window | the window region of S-08, if the window is in that frame | ACT3 | R4.4 | Awaiting capture. If no ACT3 framing shows the window, the log says so |
| S-14 Expert photo lens | laptop tab 2, magnifier on, lens centred on the rectangle centre of `CERT_TEXT` and of `SIX_FINGER` (`EXPERT_AREAS` in `hitAreas.ts`) and on (20, 20); the same positions before and after | ACT1 | R6.1, R6.3, R6.4 | Awaiting capture |
| S-15 Officer photo lens | phone thread 2 with marking enabled, lens on the rectangle centre of `INSIGNIA`, `NAMEPLATE` and `ACCOUNT` (`OFFICER_AREAS`) and on (20, 20); the same positions before and after | ACT1 | R6.1, R6.3, R6.4, R6.5 | Awaiting capture |
| S-16 Cabinet photo | cabinet screen | ACT1 | R6.6, R7.1 | Awaiting capture |
| S-17 OBJ_01 close-up HUD | OBJ_01 close-up open | ACT1 | R9.2 (the `Hud.tsx:33` candidate in `investigation-room/HANDOFF.md`) | Awaiting capture |
| S-18 Start menu | START_MENU | EN | R9.2 | Captured at both sizes; no visible bug seen |
| S-19 Light cut | the rewind `cut` step (RD-R3.1), reached with `playToAct3Handoff` and `beforeReconstruct` freezing `page.clock`, then advanced to `cut`; the Camera where the Player pressed Reconstruct | ACT2 to ACT3, Present lights dark | R5.7 | Awaiting capture. If the laptop is not in frame, the log says so and the `screenFollowFactor` unit test is the check |

Before the art lands, S-08 to S-12 are taken on the base of the art task that needs them; until `rewind-and-debrief/11.3` merges, S-10 and S-11 show no vibration and are recorded as such.

## Asset and shot table

"Method" is how the asset is made. "Credit" is what `CREDITS.md` gets. "Keep or drop" is judged on the Same_Angle_Pair of the listed Shots, together with the thresholds below.

| # | Purpose | 23:40 | 23:15 | File or component | Exists | Change | Method | Credit | Keep or drop |
|---|---|---|---|---|---|---|---|---|---|
| A-1 | Passbook as focal point from the door | Torn halves under a cold pool | n/a (A-8) | `PresentArtProps.tsx` §1; `lightPools.ts` | Halves, paper core, `present-passbook-key` light | Add a cold shade decal on the Desk top that leaves a tight pool around the passbook; make the paper core edge brighter by material colour only | DataTexture shade, `meshBasicMaterial` black with alpha, `depthWrite={false}` | Original, listed as `lightPools.ts` | Keep if a Reviewer picks the passbook first in S-01 at both sizes; drop the decal otherwise |
| A-2 | Focused cold light, dark corners, a readable Family_Corner | Floor pool under the tube, corners dark, cabinet outline readable | Same geometry under warm or red light | `RoomArchitectureArt.tsx` §1, §7, §9; `lightPools.ts` | Tube light, fog, cabinet art | Floor shade decal around the tube pool; lighter edge colours on the cabinet doors, handles and frame so the outline separates from the wall | DataTexture shade; Lambert colour tweaks | Original | Keep if S-07 meets the 1.5:1 crop contrast of R2.2 and S-01 still reads dark in the corners |
| A-3 | Objects anchored to the floor | Chair, Desk legs, wastebasket | Upright chair, Desk legs | `RoomArchitectureArt.tsx` §5, §8; `PresentArtProps.tsx` §3; `lightPools.ts` | Soft shadow planes under all of them | Add a small dark core under each leg and the wastebasket base, inside the existing soft plane | `contactCoreTexture` | Original | Keep if the contact reads in S-01 and S-03; drop the cores that add nothing visible |
| A-4 | Rain behind glass | Present rain behind new glass | Glass in front of the rain slot (J-5) | `RoomArchitectureArt.tsx` §10; `lightPools.ts` | Backdrop, bars, mullions, curtains; no glass | Glass layer at +0.034 with `renderOrder={2}`, drawn after the rain and `window-glow` | `glassStreakTexture`, Lambert, transparent | Original | Keep if S-06 reads as rain seen through glass |
| A-5 | Laptop says "frozen" at 23:40 | Red frozen Screen_Graphic | n/a | `laptopScreens.ts`, `LaptopScreenFace.tsx`, mounted in `PresentArtProps.tsx` §5 | Emissive `laptop-screen` block and `laptop-line-*` bars | Textured plane 2 mm in front of the bars, following `laptop-screen` brightness | DataTexture 160 texels high, width from the mount's aspect (240 at 23:40, 213 at 23:15): red field, white padlock, a balance bar struck through, a warning triangle; peak luma capped so A-1 stays first | Original, listed as `laptopScreens.ts` | Keep if a Reviewer reads "account frozen" in S-04 and S-01 still has the passbook first; else drop and keep the bars |
| A-6 | Laptop says "profit", then "frozen", at 23:15 | n/a | `greenProfit`: rising green candles and an up arrow; `redFrozen`: the A-5 layout | `laptopScreens.ts`, `LaptopScreenFace.tsx`, mounted in `FlashbackArtProps.tsx` §4 | `fb-laptop-screen` block and four art bars | Replace the four art bars with the textured plane keyed by `look.laptop`, following `fb-laptop-screen` | Same as A-5 | Original | Keep if S-08 reads as profit and S-09 as the same frozen screen as S-04 |
| A-7 | Phone found at 23:40 | Face down, one lit edge | n/a | `PresentArtProps.tsx` §6 | Case leaking one edge | Lengthen the lit edge and add a faint lit spot on the shelf top under it, so it shows from S-01. The spot and the lengthened edge use `meshBasicMaterial` whose opacity is multiplied each frame by `screenFollowFactor` of the `phone-glow` block (base 1.55 in `roomBlocks.ts`), found as `LaptopScreenFace` finds its block, so they go dark with the light cut (D-2) | Mesh change, follow mechanism of `LaptopScreenFace` | Original | Keep if the lit edge shows in S-01 at 1280 × 720 and, where the phone is in the S-19 frame, is dark there; otherwise drop the spot |
| A-8 | Phone that vibrates as one | n/a | Face up on the Desk; Phone_Cluster | `FlashbackArtProps.tsx` §5 (`FlashbackArtPhone`) | `art-fb-phone` group | Split out `FlashbackArtPhone` and the `phone` prop | Refactor inside the art file | none | Always kept (interface only); its effect is checked in S-10 after J-3 |
| A-9 | Intact passbook is the same book | n/a | Whole burgundy passbook | `FlashbackArtProps.tsx` §2 | Covers `#7d1e26`, gold bar | Match cover colour and emblem to the 23:40 halves where S-08 shows a difference | Colour change | none | Keep if S-08 and S-02 show the same book |
| A-10 | Same room at Seat_View | n/a | Desk veneer, cup ring, window, plaster in frame | Shared `Room` geometry | Shared already | None planned; if S-08 shows fewer than three shared surfaces, a warm shade decal on the Desk top in `FlashbackArtProps` lets the veneer read | DataTexture shade | Original | Keep only if S-08 needed it |
| A-11 | Expert photo (P1) | Laptop tab 2 | n/a | `ExpertPhotoArt.tsx`, wired in `Laptop.tsx` | Inline SVG `ExpertPhoto` | Redraw "Master Quang" with a six-finger hand inside `SIX_FINGER` and warped certificate text inside `CERT_TEXT` | Vector SVG in TSX, or WebP under DD-4 | Original (raster: made for this project by `<contributor handle>`) | Keep if S-14 shows both Signs easier to recognise and the hit journey passes; else keep `ExpertPhoto` |
| A-12 | Officer photo (P1) | Phone thread 2 | n/a | `OfficerPhotoArt.tsx`, wired in `Thread2.tsx` | Inline SVG plus two DOM boxes | Redraw "Lt. Col. Hung" with a wrong insignia inside `INSIGNIA`, the garbled name plate inside `NAMEPLATE`, the localized personal account strip inside `ACCOUNT`; drop the duplicated `data-testid` | Vector SVG in TSX, or WebP under DD-4, plus two DOM boxes (name plate `aria-hidden`, account strip read by assistive tech, as today) | Original (raster: made for this project by `<contributor handle>`) | Keep if S-15 shows the three Signs easier to recognise and the hit journey passes; else keep `OfficerPhoto` |
| A-13 | Family_Photo (P1) | Cabinet screen | n/a | `FamilyPhotoArt.tsx`, wired in `Cabinet.tsx` | SVG in `cabinet-portrait-frame` | Redraw Ms. Lan with her adult son Minh, same viewBox (raster: an `img` filling the frame width with the inline styles of `FamilyPhotoArt` in "Files and interfaces"). The 3D frame on the cabinet keeps `familyPortraitTexture` unchanged | Vector SVG in TSX, or WebP under DD-4 | Original (raster: made for this project by `<contributor handle>`) | Keep if a Reviewer recognises mother and son in S-16 at both sizes |
| A-14 | Any GLB | none | none | none | none | Not planned | GLB gate | per gate | Only through the gate |

Images are original and of fictional people. They copy nothing from the two reference games (requirements OQ-1), use no real person's likeness and no real official emblem: the "officer" insignia is invented.

## Measurement

### Protocol

- **Same everything.** Before and after are taken on the same Capture_Machine, from `npm run build` then `npm run preview`, in the same Chromium version, with the same WebGL renderer string, viewport, Language (EN) and Reduce effects value, in a headed, foreground window. The log records OS, browser version, renderer string, display refresh rate and the commit SHA of each run.
- **Before is the task's base.** Each art task captures its "before" on its own base commit and its "after" on its head. Task 1.1 takes the first real baseline on its base, which contains the Art_Baseline.
- **Probe.** `tests/e2e/environment-art/perfProbe.ts` is a Playwright init script, test-only, with no production code. It wraps `getContext` on the canvas to count, per animation frame, the WebGL draw calls (`drawArrays`, `drawElements` and their instanced forms), the triangles they draw and the `linkProgram` calls, and it records `requestAnimationFrame` timestamps. The same probe runs before and after, so its own overhead cancels out.
- **Sampling.** At each 3D Shot (S-01, S-02, S-06, S-07, S-08, S-09): wait until `data-camera` is still, discard 60 frames, record 600 frames; repeat three times. The log gives the median p50 and p95 frame time across the three runs, the spread (max − min of the three p95 values), and the draw calls and triangles of a still frame.
- **Load size.** The raw and gzip sizes of every file in `dist/assets` from the `npm run build` output.
- **What does not count.** Audit scores, frame rates from other machines and CI timings under software WebGL are not acceptance conditions (R11.5). CI still has to stay green.

### Regression thresholds

| Metric | Threshold per Shot (after vs before) | Why |
|---|---|---|
| p95 frame time | at most +10 % or +2 × the baseline spread, whichever is larger | 10 % of a 16.7 ms frame keeps about 1.7 ms of headroom at 60 Hz; a change smaller than the run-to-run spread cannot be told from noise |
| p50 frame time | recorded, not gated | p95 catches the hitches the Player feels |
| Draw calls | at most +15 % | each decal or mesh is one draw call; under CI software WebGL the cost grows with draw calls and overdraw, which is why PR #46 dropped six shell slabs and raised the expect timeout |
| Triangles | at most +25 % | cheap on a GPU, slower under software WebGL |
| Programs linked | at most +2 over the whole run | each new material variant compiles a shader; the Art_Baseline limits lights for first-frame compile time |
| Initial load, JS + CSS gzip | at most +25 kB for P0, +60 kB with P1 | baseline 416.91 + 16.73 kB gzip; procedural code and vector photos are small, and a larger jump means an asset slipped in. A raster photo (DD-4) is a separate file in `dist/assets`, at most 150 kB each, recorded with the other sizes |

### Keep or drop

1. A change that meets its row's keep criterion and every threshold is kept.
2. A change over a threshold whose keep criterion fails is dropped by the task, and the task's capture log rows record the numbers (R11.4).
3. A change over a threshold whose keep criterion holds goes to the spec owner with its Same_Angle_Pair and numbers; the owner keeps or drops it and the task's capture log rows record the decision.

### Capture log

The capture log is `.kiro/specs/case-01-environment-art/capture-log.md`, created by task 1.1 and later written only by task 7. It lists, per Shot and viewport: file name and SHA-256 of each PNG, the commit, the Capture_Machine fields, the probe numbers, the crop boxes and values used for R2.2 and R3.1, and any HUD or menu bug found (R9.2).

Every other art task (2, 3, 4.1, 4.2, 5, 6) records its rows (before and after numbers, crop values, drops, owner decisions, HUD or menu bugs) in a `Capture log` section of its PR description, in the column layout of `capture-log.md`. Task 7 copies every merged task's section into `capture-log.md`. These are the task's "capture log rows" in the requirements.

Captures are written to `${ART_OUT_DIR}/<sha>/<shot>-<width>x<height>.png`, outside the Playwright `outputDir`, because Playwright empties `test-results/` at the start of every run. `ART_OUT_DIR` defaults to `../kiroween-art-captures`, a sibling of the worktree and outside git. `capture.spec.ts` and `perf.spec.ts` create the folder and never delete it, so a task's before PNGs on its base survive the after run on its head. The PNGs are attached to the task PR.

## Ownership and turns

`src/world/art/**`, `src/ui/overlays/photos/**`, `tests/e2e/environment-art/**` and `capture-log.md` belong to this spec. The join points below belong to other specs.

This table holds rules only. Who is writing a join-point file changes from day to day, so the spec does not record it: before writing a join-point file, a task reads the current writers with the J-8 procedure, and the integrator does the same before assigning a task (tasks.md Notes). The list read when the docs PR of this spec was opened is in that PR's body, stamped with the time and SHAs it was read at. The "Writer state" column says only whether the file has a known next writer in another spec.

| Join | File | Owner (spec task) | Writer state | Rule |
|---|---|---|---|---|
| J-1 | `src/world/room/Room.tsx` | `investigation-room/3.1`, `9.1` (done) | none | Not edited. Present lights stay as they are (R3.5). Art reaches the scene through `RoomArchitectureArt` and `PresentArtProps`, already mounted. |
| J-2 | `src/world/room/roomBlocks.ts` | `investigation-room/3.1`, `9.1` (done) | none | Not edited. `LaptopScreenFace` covers `laptop-screen` and reads its brightness only. |
| J-3 | `src/world/flashback/FlashbackProps.tsx` | `rewind-and-debrief/2.2` (done), next `rewind-and-debrief/11.3` | next writer `rewind-and-debrief/11.3`; current branch in the docs PR body | Not edited by this spec. Task 5 sends the J-3 example to the implementer of `rewind-and-debrief/11.3`, found with the J-8 listing (`task/rewind-and-debrief-11` or `-11.3`). Task 5 ships `FlashbackArtPhone` and the `phone` prop with default `'inline'`. The `rewind-and-debrief` owner adds to 11.3, in 11.3's own turn: render `FlashbackArtProps` with `phone="external"` and put `FlashbackArtPhone` inside `PhoneVibration` with the phone block. If 11.3 merged before task 5, the same change is a one-line follow-up by the owner of `FlashbackProps.tsx`. Task 5 sends this as a blocking example to the `rewind-and-debrief` owner. If 11.3 merged without J-3, task 7 records a finding against `FlashbackProps.tsx` for that owner (repro: S-10, the art phone stays still while the phone block moves) and marks R5.5 "blocked on J-3", not failed. |
| J-4 | `src/world/flashback/FlashbackLights.tsx`, `lightModes.ts` | `rewind-and-debrief/2.2` (done), next `rewind-and-debrief/11.1` | next writer `rewind-and-debrief/11.1`; current branch in the docs PR body | Not edited. Light timing, fades and the light count per mode stay there. |
| J-5 | `src/world/flashback/flashbackBlocks.ts` (`FLASHBACK_WINDOW.rainZ`, `rain.area`) | `rewind-and-debrief/2.2` (done) | none | Not edited by this spec. Request to the `rewind-and-debrief` owner: put the 23:15 rain in the rain slot (+0.024 to +0.032 from `minZ`) inside the window rectangle, so RD-R4.2 can be seen. The owner decides the task and turn. |
| J-6 | `src/world/flashback/CameraRig.tsx`, `cameraRig.ts` / `cameraRigMath.ts` | `rewind-and-debrief/11.2` | next writer `rewind-and-debrief/11.2`; current branch in the docs PR body | Not edited. `rewind-and-debrief` tasks.md 11.2 Owns `cameraRig.ts`, while `main` and the 11.2 branch have `cameraRigMath.ts`; the mismatch is reported to the `rewind-and-debrief` owner, and this spec does not decide it. |
| J-7 | `src/ui/overlays/Laptop.tsx`, `phone/Thread2.tsx`, `Cabinet.tsx` and their tests | `investigation-room/10.1`, `10.2`, `9.9` (done) | none | Task 6 edits them after the `investigation-room` owner writes "turn given to case-01-environment-art/6" in task 6's PR, having checked that no open branch or PR touches them. Only the photo call site changes: import the art component; `role="img"` and `aria-label` move to the art component's root, and the call-site wrapper drops them, so there is one `img` role per photo; size and the `found` or `marked` props stay; delete the replaced function. |
| J-8 | `src/world/assets/CREDITS.md` | `investigation-room/3.1`, `9.1` (done); next `rewind-and-debrief/10.1`, then `rewind-and-debrief/13.3` | next writers `rewind-and-debrief/10.1` and `rewind-and-debrief/13.3`; current branches and worktree edits in the docs PR body | In this spec, tasks 5 and 6 supply its lines and, under (c) below, write it, append only, each listing its files (task 6: the photo files it actually swapped; task 5: `lightPools.ts`, `laptopScreens.ts`, `LaptopScreenFace.tsx`). Tasks 5 and 6 never write it at the same time: whichever is open second waits for the other to merge. Before writing, the task runs `git fetch origin`, then lists every branch that could write the file with `git for-each-ref --format='%(refname:short)' 'refs/heads/task/rewind-and-debrief-*' 'refs/remotes/origin/task/rewind-and-debrief-*'` and `gh pr list --state open --json number,headRefName --jq '.[] | select(.headRefName | startswith("task/rewind-and-debrief-"))'`, runs `git -C <worktree> status --short --untracked-files=all` for every `rewind-and-debrief` worktree in `git worktree list`, and asks the integrator whether such a worktree exists in another clone. A branch for 10.1 or for task 13 (named `-10.1`, `-10`, `-13.3` or `-13`) is open when its head is not an ancestor of `origin/main` (`git merge-base --is-ancestor <ref> origin/main` exits 1), when its worktree prints any line for that status command, or when it has an open PR; a branch with none of the three has finished and does not count. (a) If such a branch is open, whether or not its diff already touches `CREDITS.md`, the task sends its lines to that branch's implementer, who appends them in that turn; the handoff note names the branch and the head SHA the lines were sent to. (b) Otherwise, if the sibling art task (5 or 6) has an open `CREDITS.md` change, the task waits for it to merge and runs the check again. (c) Otherwise it appends its own lines. The handoff note quotes the command output and says which happened. Under (a) the lines are a request outside that `rewind-and-debrief` task's Work, so they can be missed: when this spec was written, `task/rewind-and-debrief-13` at `24da975` (13.3) had committed a `CREDITS.md` change that adds the font line and no art file. Task 7 therefore checks on the QA head that every supplied name is in the file (R10.4); a missing name is a finding for the task that supplied it, which appends the line in a follow-up PR in this turn: path (c) once that `rewind-and-debrief` branch has merged, path (a) again while it is still open. |
| J-9 | `tests/e2e/helpers/journey.ts` | `investigation-room/17.1`; last edited by the `rewind-and-debrief` 7.x branches merged in PR #47 | none open at `5e433bb` | Read-only import. If a helper this spec needs is missing, it is a blocking request to the `investigation-room` owner. |
| J-10 | `src/ui/magnifier/hitAreas.ts`, `ImageMagnifier.tsx` | `investigation-room/9.5` (done) | none | Not edited. The M-key-under-Pause defect (`ImageMagnifier.tsx:67`) stays with its owner. |
| J-11 | HUD, menu and theme files under `src/ui/hud`, `src/ui/screens`, `src/ui/pause`, `src/ui/theme` | approved, no spec task | none | Not edited (R9.1). Bugs are recorded and handed over (R9.2). |

`src/app/**` is not touched: it changes only in the Integration tasks of the other specs, and `rewind-and-debrief/10.1` is the next one.

## Testing strategy

- **Unit (Vitest, node).** `lightPools.test.ts` and `laptopScreens.test.ts`: same output for the same call; size, format and colour space; `laptopScreenTexture(kind, aspect)` width follows the aspect; `screenFollowFactor` clamps to [0, 1] and returns 0 for a missing or non-Lambert material; shade textures are transparent at the centre and opaque toward the edge; `screenPeakLuma` is reported per kind, and task 5 checks R3.1 on the S-01 capture once the screen is mounted; `redText` and `redFrozen` share the frozen layout; `greenProfit` is mostly green and the frozen kinds mostly red.
- **Unit (Vitest, jsdom).** For each photo component: every `EXPERT_FEATURES` and `OFFICER_FEATURES` point lies within 12 px of its `hitAreas.ts` rectangle centre and at least 8 px from each edge (R6.3); the root has `role="img"` and the given `aria-label`; the officer account strip renders `accountText` and is not `aria-hidden`; the rendered markup has no `id`, `data-testid` or `data-evidence` (R6.5); a vector photo has a 480 × 360 viewBox (220 × 175 for the Family_Photo); a raster photo (DD-4) renders as an `img` with empty `alt` under the `role="img"` root, in a 480 × 360 box for a Magnifier_Photo and with inline `width: 100%`, `height: auto` and `aspect-ratio: 220 / 175` for the Family_Photo, from a source of at least 1200 × 900 (Family_Photo at least 550 × 438) and at most 150 kB.
- **Journeys (Playwright).** `magnifier-hits.spec.ts` runs in the default suite at both viewports: with the magnifier on, a click at the rectangle centre of each Sign (where R6.3 puts the drawn Sign, so the journey needs no change when a photo is redrawn) shows it as found (IR-R17.8, IR-R19.11), and a click at (20, 20) changes no mark and no clue counter. `capture.spec.ts` (`ART_CAPTURE=1`) and `perf.spec.ts` (`ART_PERF=1`) are opt-in, so CI time does not change. The existing journeys, `readability.spec.ts` above all, run unchanged.
- **Human look.** The Reviewer checks the criteria listed in requirements "Criteria awaiting a human look on a real device" on the Same_Angle_Pairs and in one play of the build.

## Decisions made in this document

- **DD-1** Light_Pools are shade decals (`meshBasicMaterial` black with alpha) and Contact_Shadows are dark decals, so neither stays lit in the dark rewind.
- **DD-2** A Screen_Graphic follows the brightness of the block it covers by reading that block's material, which keeps R5.7 without a change to `Room.tsx` or `flashbackBlocks.ts`. When the block cannot be found the face is dark, so a failure shows as a missing screen in S-01 and S-04, never as a screen that stays lit through the light cut (S-19). The alternative, passing a `level` prop from `PresentProps`, needs an `investigation-room` turn and is kept as a fallback if reading the block proves fragile.
- **DD-3** `redText` and `redFrozen` share one frozen layout: the Player sees the 23:15 screen become the 23:40 screen.
- **DD-4** The P1 photos are vector SVG in TSX. They stay sharp under the 2.5× lens, add no file to fetch and fit the inline-SVG pipeline the photos use today. A raster photo is allowed instead when it shows the Signs better under the lens (R6.1), on these terms: a WebP file at `src/ui/overlays/photos/assets/<name>.webp`, imported through the module declaration `src/ui/overlays/photos/assets/assets.d.ts` (owned by task 4.1; `tsconfig.json` has no `vite/client` types), shown as an `img` with empty `alt` inside the `role="img"` root; a source of at least 1200 × 900 (the 480 × 360 box at the 2.5× lens zoom; Family_Photo at least 550 × 438), at most 150 kB per file, bundled by Vite and recorded in the `dist/assets` sizes (R11.2). Provenance: the PR states who made the image and how, and attaches the source or layered working file; `CREDITS.md` lists it as original work made for this project by `<contributor handle>` (R10.4). No other image file goes under `src/ui/overlays/photos/`.
- **DD-5** The capture and performance journeys are opt-in by environment variable; the magnifier hit journey is in the default suite because it guards IR-R17.6, IR-R17.7 and IR-R19.9 on every head.
- **DD-6** No GLB in this pass (GLB gate).

## Open items for the spec owners

- Name the two reference games (requirements OQ-1) before task 4.1 or 4.2 is reviewed.
- Decide J-5 (the 23:15 rain slot) in the `rewind-and-debrief` spec.
- Add the J-3 line to the work of `rewind-and-debrief/11.3`, or schedule its follow-up.
- Settle the J-6 file name: `rewind-and-debrief/11.2` Owns `cameraRig.ts`, the code has `cameraRigMath.ts`.
- Decide whether `visual-direction.md` and `run-state.md` should name `d51dc7e` as the baseline (requirements OQ-3).
