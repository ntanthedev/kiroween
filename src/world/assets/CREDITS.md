# Asset credits

There are zero external image, model, font, or audio files in `src/world`.

All 3D architecture, period Vietnamese apartment (*Lầu Chú Hỏa*-inspired) surface finishes, Present (23:40) / Flashback (23:15) props, synthesized audio cues, and 2D Case #01 portraits are original works created for this project (bundled statically with zero play-time network fetches):

- **Blockout & collision/targeting bounds**: `src/world/room/layout.ts`, `src/world/room/roomBlocks.ts`, and `src/world/flashback/flashbackBlocks.ts`.
- **Deterministic procedural `THREE.DataTexture` surface maps** (`src/world/art/proceduralTextures.ts`):
  - `encausticTileTexture` & `encausticTileRoughnessTexture` — classic Vietnamese encaustic cement tile (*gạch bông cổ điển*) 2×2 sheet with slate-teal and terracotta geometric/lotus border, grime grout, and aged mineral stain.
  - `plasterWallTexture`, `dampStainDecalTexture`, `exposedBrickDecalTexture`, `meanderFriezeTexture`, `ceilingRotDecalTexture` — aged ochre-olive lime-wash plaster (`#9c9273`), Indochine Greek-key wall frieze, ceiling/wall roof-leak seepage & rot decals, and irregular peeling plaster exposing red clay bricks.
  - `woodVeneerTexture`, `peelingDoorTexture`, `rainyNightBackdropTexture`, `corkboardDossierTexture` — lengthwise mahogany/teak wood veneer with worn front wrist rub zone, weathered slate-teal/green colonial paneled door with flaking paint edges, stormy night exterior silhouette backdrop, and aged corkboard dossier texture.
  - `chairScuffDecalTexture`, `contactShadowTexture`, `cupRingDecalTexture`, `tornPaperEdgeTexture`, `familyPortraitTexture` — floor chair-shove scrape tracks, soft ambient-occlusion contact shadows, shared dried tea-cup stain ring, fibrous jagged white torn paper core, and warm stylized two-person portrait silhouette (Ms. Lan & Minh).
- **Procedural cobweb corner texture** (`src/world/art/cobwebGeometry.ts`): `cobwebCornerTexture` — deterministic procedural `THREE.DataTexture` radial/spiral cobweb alpha sheet with zero external downloads.
- **Handheld flashlight rig, aim math & state** (`src/world/FlashlightRig.tsx`, `src/world/flashlightMath.ts`, `src/interaction/flashlightState.ts`): authored procedural TypeScript flashlight viewmodel geometry, camera-relative spotlight/bounce math, and toggle state store (zero external assets).
- **Light-pool shade decals, contact cores & window glass** (`src/world/art/lightPools.ts`): `coldPoolShadeTexture`, `warmPoolShadeTexture`, `contactCoreTexture`, `glassStreakTexture`, `phoneGlowSpotTexture` — original deterministic procedural `THREE.DataTexture` maps built with `createPrng` (no external assets).
- **Per-state glyph-free laptop Screen_Graphics** (`src/world/art/laptopScreens.ts`, `src/world/art/LaptopScreenFace.tsx`): `laptopScreenTexture` (`greenProfit`, `redText`, `redFrozen`), `screenPeakLuma`, `screenFollowFactor` — original procedural `THREE.DataTexture` graphics following block `emissiveIntensity` (no external assets, no embedded text).
- **Architectural & prop meshes**: `src/world/art/RoomArchitectureArt.tsx`, `src/world/art/PresentArtProps.tsx`, and `src/world/art/FlashbackArtProps.tsx`.
- **Synthesized Web Audio cues** (`src/app/cues.ts`, `src/app/webAudioPort.ts`): original procedural Web Audio oscillator and filtered-noise recipes for all seven ACT3 cues (`rewindCassette`, `heavyBreathing`, `ting`, `messagePing`, `phoneVibrate`, `ringtone`, `frozenThud`; no external audio files).
- **2D Evidence & Family Photos** (`src/ui/overlays/photos/ExpertPhotoArt.tsx`, `src/ui/overlays/photos/OfficerPhotoArt.tsx`, `src/ui/overlays/photos/FamilyPhotoArt.tsx`, `src/ui/overlays/photos/assets/expert-quang.webp`, `src/ui/overlays/photos/assets/officer-hung.webp`, `src/ui/overlays/photos/assets/family-lan-minh.webp`): original work made for this project by `@ntanthedev` — fictional Vietnamese portraits bundled statically via Vite (no real person's likeness, invented non-regulation insignia, zero external fetches).

An external third-party asset must be CC0 or licensed for a public open-source repository (`tech.md`). Recorded third-party assets, one row per file:

| File | Source URL | License |
|---|---|---|
| `src/ui/debrief/assets/fonts/PlusJakartaSans-Variable.ttf` | https://github.com/google/fonts/tree/main/ofl/plusjakartasans (`PlusJakartaSans[wght].ttf`, upstream: https://github.com/tokotype/PlusJakartaSans) | SIL Open Font License 1.1 (`src/ui/debrief/assets/fonts/OFL.txt`) |
